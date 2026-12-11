import { storage } from '../services/storageService.js';

export function createRateLimiter({ name, maxRequests = 30, windowMs = 60 * 1000 }) {
  return (req, res, next) => {
    const ip =
      req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
      req.socket?.remoteAddress ||
      'unknown';
    const owner = req.auth?.ownerId || 'anon';
    const key = `${name}:${owner}:${ip}`;
    const result = storage.checkRateLimitBucket(key, maxRequests, windowMs);

    res.setHeader('X-RateLimit-Remaining', String(result.remaining));
    if (!result.allowed) {
      return res.status(429).json({
        error: 'Too many requests. Please wait a short moment before trying again.',
        retryAfterMs: Math.max(0, result.resetAt - Date.now()),
      });
    }
    return next();
  };
}
