import { getEnv } from '../config/env.js';
import { generateRandomId, signToken, verifyToken } from '../services/crypto.js';
import { hasRequiredGmailScopes } from '../services/gmailService.js';
import { storage } from '../services/storageService.js';

export const SESSION_COOKIE = 'nova_session';
export const DEMO_COOKIE = 'nova_demo_id';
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

export async function attachSession(req, res, next) {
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
            user: {
              id: user.id,
              email: user.email,
              name: user.name,
              picture: user.picture,
              oauthScope: user.oauthScope || '',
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

    let demoData = null;
    const rawDemo = req.cookies?.[DEMO_COOKIE];
    if (rawDemo) {
      const decoded = verifyToken(rawDemo);
      if (decoded?.mode === 'demo' && decoded?.visitorId) {
        demoData = decoded;
      }
    }

    if (!demoData) {
      const visitorId = generateRandomId(16);
      demoData = { mode: 'demo', visitorId };
      const signed = signToken(demoData, 60 * 60 * 24 * 30);
      res.cookie(DEMO_COOKIE, signed, getCookieOptions(30 * 24 * 60 * 60 * 1000));
    }

    req.auth = {
      authenticated: false,
      ownerType: 'demo',
      ownerId: `demo:${demoData.visitorId}`,
      userId: null,
      scopeValid: false,
      tokenStatus: 'demo',
      needsReconnect: false,
      user: null,
    };
    return next();
  } catch (err) {
    return next(err);
  }
}
