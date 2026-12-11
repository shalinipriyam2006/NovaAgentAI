import { Router } from 'express';
import { getEnv, getPublicCapabilities } from '../config/env.js';
import {
  getCookieOptions,
  OAUTH_TX_COOKIE,
  SESSION_COOKIE,
} from '../middleware/auth.js';
import {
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

router.get('/me', async (req, res) => {
  const capabilities = getPublicCapabilities();
  const env = getEnv();

  let demoMessagesUsedToday = 0;
  if (req.auth.ownerType === 'demo') {
    demoMessagesUsedToday = await storage.countDemoMessagesToday(req.auth.ownerId);
  }

  res.json({
    mode: req.auth.ownerType,
    authenticated: req.auth.authenticated,
    user: req.auth.user,
    scopeValid: req.auth.scopeValid,
    tokenStatus: req.auth.tokenStatus,
    needsReconnect: req.auth.needsReconnect,
    requiredScopes: REQUIRED_GMAIL_SCOPES,
    demoUsage: {
      usedToday: demoMessagesUsedToday,
      dailyLimit: env.demoDailyMessageLimit,
    },
    capabilities,
    oauthNotice:
      'Google OAuth apps in Testing mode allow only configured Test Users in Google Cloud Console. Public Gmail access for arbitrary users requires Google OAuth verification.',
  });
});

router.get('/google', (req, res) => {
  const env = getEnv();
  const capabilities = getPublicCapabilities();

  if (!capabilities.googleOAuthConfigured) {
    const msg = encodeURIComponent(
      'Google OAuth is not configured yet. Set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_REDIRECT_URI in environment variables.'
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
        ? 'Google sign-in was cancelled or your Google account is not yet added as a Test User in Google Cloud Console.'
        : `Google OAuth error: ${String(error)}`;
    return res.redirect(`${env.appUrl}/?authError=${encodeURIComponent(friendly)}`);
  }

  const rawTx = req.cookies?.[OAUTH_TX_COOKIE];
  res.clearCookie(OAUTH_TX_COOKIE, { path: '/' });

  const tx = verifyToken(rawTx);
  if (!tx || !state || tx.state !== String(state)) {
    return res.redirect(
      `${env.appUrl}/?authError=${encodeURIComponent(
        'OAuth state verification failed or expired. Please try connecting Google again.'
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
          'Connected, but Gmail read/compose checkboxes were not both granted. Please reconnect and allow both Gmail permissions.'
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

router.patch('/preferences', async (req, res, next) => {
  try {
    if (!req.auth.authenticated || !req.auth.userId) {
      return res.json({ ok: true, mode: 'demo', preferences: req.body || {} });
    }
    const updated = await storage.updateUserPreferences(req.auth.userId, req.body || {});
    return res.json({ ok: true, preferences: updated?.preferences || {} });
  } catch (err) {
    return next(err);
  }
});

router.post('/logout', (_req, res) => {
  res.clearCookie(SESSION_COOKIE, { path: '/' });
  res.json({ ok: true, mode: 'demo' });
});

export default router;
