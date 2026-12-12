import { getEnv } from '../config/env.js';
import { verifyToken } from '../services/crypto.js';
import { hasRequiredGmailScopes } from '../services/gmailService.js';
import { storage } from '../services/storageService.js';

export const SESSION_COOKIE = 'nova_session';
export const OAUTH_TX_COOKIE = 'nova_oauth_tx';

export function getCookieOptions(maxAgeMs) {
  const { isProd } = getEnv();
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
    maxAge: maxAgeMs,
  };
}

export async function attachSession(req, _res, next) {
  try {
    const rawSession = req.cookies?.[SESSION_COOKIE];
    if (rawSession) {
      const decoded = verifyToken(rawSession);
      if (decoded?.mode === 'live' && decoded?.userId) {
        const user = await storage.getUserById(decoded.userId);
        if (user) {
          const scopeValid = hasRequiredGmailScopes(user.oauthScope || '');
          const tokenStatus = !scopeValid
            ? 'insufficient_scope'
            : user.tokenStatus || 'active';

          req.auth = {
            authenticated: true,
            ownerType: 'live',
            ownerId: `user:${user.id}`,
            userId: user.id,
            scopeValid,
            tokenStatus,
            needsReconnect: !scopeValid || tokenStatus !== 'active',
            aiProcessingConsent: Boolean(user.aiProcessingConsent),
            user: {
              id: user.id,
              email: user.email,
              name: user.name,
              picture: user.picture,
              oauthScope: user.oauthScope || '',
              aiProcessingConsent: Boolean(user.aiProcessingConsent),
              aiConsentUpdatedAt: user.aiConsentUpdatedAt || null,
              preferences: user.preferences || {
                theme: 'system',
                defaultTone: 'formal',
                language: 'auto',
              },
            },
          };
          return next();
        }
      }
    }

    req.auth = {
      authenticated: false,
      ownerType: 'unauthenticated',
      ownerId: null,
      userId: null,
      scopeValid: false,
      tokenStatus: 'unauthenticated',
      needsReconnect: false,
      aiProcessingConsent: false,
      user: null,
    };
    return next();
  } catch (err) {
    return next(err);
  }
}

export function requireAuth(req, res, next) {
  if (!req.auth?.authenticated || !req.auth?.userId || !req.auth?.ownerId) {
    return res.status(401).json({
      error: 'Authentication required. Please sign in with your Google account.',
      code: 'AUTH_REQUIRED',
    });
  }
  return next();
}

export function requireAiConsent(req, res, next) {
  if (!req.auth?.aiProcessingConsent) {
    return res.status(403).json({
      error:
        'AI processing consent is required before sending mailbox content to Google Gemini. Please review and enable AI processing consent in Settings or the consent dialog.',
      code: 'AI_CONSENT_REQUIRED',
    });
  }
  return next();
}
