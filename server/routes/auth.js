import { Router } from 'express';
import { getEnv, getPublicCapabilities } from '../config/env.js';
import {
  getCookieOptions,
  OAUTH_TX_COOKIE,
  requireAuth,
  SESSION_COOKIE,
} from '../middleware/auth.js';
import {
  decryptSecret,
  encryptSecret,
  generatePKCE,
  generateRandomId,
  signToken,
  verifyToken,
} from '../services/crypto.js';
import {
  buildGoogleAuthUrl,
  exchangeCodeForTokens,
  fetchGoogleUserProfile,
  hasRequiredGmailScopes,
  REQUIRED_GMAIL_SCOPES,
} from '../services/gmailService.js';
import { storage } from '../services/storageService.js';

const router = Router();

async function revokeGoogleTokenBestEffort(user) {
  try {
    const encrypted = user?.encryptedRefreshToken || user?.encryptedAccessToken;
    if (!encrypted) return;
    const token = decryptSecret(encrypted);
    if (!token) return;
    await fetch('https://oauth2.googleapis.com/revoke', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ token }).toString(),
      signal: AbortSignal.timeout(5000),
    });
  } catch {
    // Best-effort revocation; local tokens and session are always cleared regardless.
  }
}

router.get('/me', async (req, res) => {
  const capabilities = getPublicCapabilities();

  res.json({
    authenticated: req.auth.authenticated,
    user: req.auth.user,
    scopeValid: req.auth.scopeValid,
    tokenStatus: req.auth.tokenStatus,
    needsReconnect: req.auth.needsReconnect,
    aiProcessingConsent: req.auth.aiProcessingConsent,
    requiredScopes: REQUIRED_GMAIL_SCOPES,
    capabilities,
  });
});

router.get('/google', (req, res) => {
  const env = getEnv();
  const capabilities = getPublicCapabilities();

  if (!capabilities.googleOAuthConfigured) {
    const msg = encodeURIComponent(
      'Google OAuth is not configured on the server. Check GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_REDIRECT_URI.'
    );
    return res.redirect(`${env.appUrl}/?authError=${msg}`);
  }

  const state = generateRandomId(24);
  const { codeVerifier, codeChallenge } = generatePKCE();

  const txToken = signToken({ state, codeVerifier }, 10 * 60);
  res.cookie(OAUTH_TX_COOKIE, txToken, getCookieOptions(10 * 60 * 1000));

  const authUrl = buildGoogleAuthUrl({ state, codeChallenge });
  return res.redirect(authUrl);
});

router.get('/google/callback', async (req, res) => {
  const env = getEnv();
  const { code, state, error } = req.query;

  if (error) {
    const friendly =
      error === 'access_denied'
        ? 'Google sign-in was cancelled or access was denied by Google authorization.'
        : `Google OAuth error: ${String(error)}`;
    return res.redirect(`${env.appUrl}/?authError=${encodeURIComponent(friendly)}`);
  }

  const rawTx = req.cookies?.[OAUTH_TX_COOKIE];
  res.clearCookie(OAUTH_TX_COOKIE, { path: '/' });

  const tx = verifyToken(rawTx);
  if (!tx || !state || tx.state !== String(state)) {
    return res.redirect(
      `${env.appUrl}/?authError=${encodeURIComponent(
        'OAuth state verification failed or expired. Please try signing in with Google again.'
      )}`
    );
  }

  if (!code) {
    return res.redirect(
      `${env.appUrl}/?authError=${encodeURIComponent('Authorization code missing from Google callback.')}`
    );
  }

  try {
    const tokens = await exchangeCodeForTokens({
      code: String(code),
      codeVerifier: tx.codeVerifier,
    });

    const profile = await fetchGoogleUserProfile(tokens.access_token);
    const expiresInSec = Number(tokens.expires_in || 3500);
    const tokenExpiry = new Date(Date.now() + expiresInSec * 1000);
    const grantedScope = tokens.scope || '';

    const user = await storage.upsertGoogleUser({
      googleId: profile.sub,
      email: profile.email,
      name: profile.name || profile.email,
      picture: profile.picture || '',
      encryptedAccessToken: encryptSecret(tokens.access_token),
      encryptedRefreshToken: tokens.refresh_token ? encryptSecret(tokens.refresh_token) : '',
      tokenExpiry,
      oauthScope: grantedScope,
    });

    if (!hasRequiredGmailScopes(grantedScope)) {
      await storage.updateUserTokenStatus(user.id, 'insufficient_scope');
    }

    const sessionToken = signToken({ mode: 'live', userId: user.id }, 60 * 60 * 24 * 7);
    res.cookie(SESSION_COOKIE, sessionToken, getCookieOptions(7 * 24 * 60 * 60 * 1000));

    if (!hasRequiredGmailScopes(grantedScope)) {
      return res.redirect(
        `${env.appUrl}/?connected=1&authError=${encodeURIComponent(
          'Connected, but both Gmail read and compose permissions were not granted. Please reconnect and approve both Gmail permissions.'
        )}`
      );
    }

    return res.redirect(`${env.appUrl}/?connected=1`);
  } catch (err) {
    console.error('[NovaAgent OAuth Callback Error]', err.message);
    return res.redirect(
      `${env.appUrl}/?authError=${encodeURIComponent(
        `Failed to complete Google sign-in: ${err.message}`
      )}`
    );
  }
});

router.patch('/preferences', requireAuth, async (req, res, next) => {
  try {
    const updated = await storage.updateUserPreferences(req.auth.userId, req.body || {});
    return res.json({ ok: true, preferences: updated?.preferences || {} });
  } catch (err) {
    return next(err);
  }
});

router.patch('/consent', requireAuth, async (req, res, next) => {
  try {
    const consent = Boolean(req.body?.aiProcessingConsent);
    const updated = await storage.updateUserAiConsent(req.auth.userId, consent);
    return res.json({
      ok: true,
      aiProcessingConsent: Boolean(updated?.aiProcessingConsent),
      aiConsentUpdatedAt: updated?.aiConsentUpdatedAt || null,
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/disconnect', requireAuth, async (req, res, next) => {
  try {
    const user = await storage.getUserById(req.auth.userId);
    await revokeGoogleTokenBestEffort(user);
    await storage.updateUserTokens(req.auth.userId, {
      encryptedAccessToken: '',
      encryptedRefreshToken: '',
      tokenExpiry: null,
      tokenStatus: 'revoked',
    });
    res.clearCookie(SESSION_COOKIE, { path: '/' });
    return res.json({ ok: true, disconnected: true });
  } catch (err) {
    return next(err);
  }
});

router.delete('/account-data', requireAuth, async (req, res, next) => {
  try {
    const user = await storage.getUserById(req.auth.userId);
    await revokeGoogleTokenBestEffort(user);
    await storage.deleteAllUserData(req.auth.userId, req.auth.ownerId);
    res.clearCookie(SESSION_COOKIE, { path: '/' });
    return res.json({
      ok: true,
      deleted: true,
      message:
        'All stored conversations, drafts, approval records, execution logs, and encrypted OAuth tokens have been deleted.',
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/logout', (_req, res) => {
  res.clearCookie(SESSION_COOKIE, { path: '/' });
  res.json({ ok: true });
});

export default router;
