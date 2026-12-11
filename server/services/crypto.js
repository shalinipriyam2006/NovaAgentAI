import crypto from 'node:crypto';
import { getEnv } from '../config/env.js';

function deriveAesKey(rawKey) {
  if (!rawKey) {
    throw new Error('TOKEN_ENCRYPTION_KEY is required for token encryption.');
  }
  if (/^[0-9a-fA-F]{64}$/.test(rawKey)) {
    return Buffer.from(rawKey, 'hex');
  }
  return crypto.createHash('sha256').update(rawKey, 'utf8').digest();
}

export function encryptSecret(plaintext) {
  if (!plaintext) return '';
  const { tokenEncryptionKey } = getEnv();
  const key = deriveAesKey(tokenEncryptionKey);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString('base64url')}.${authTag.toString('base64url')}.${encrypted.toString('base64url')}`;
}

export function decryptSecret(payload) {
  if (!payload) return '';
  const parts = String(payload).split('.');
  if (parts.length !== 3) {
    throw new Error('Invalid encrypted secret format.');
  }
  const [ivB64, tagB64, dataB64] = parts;
  const { tokenEncryptionKey } = getEnv();
  const key = deriveAesKey(tokenEncryptionKey);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivB64, 'base64url'));
  decipher.setAuthTag(Buffer.from(tagB64, 'base64url'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataB64, 'base64url')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}

export function signToken(payload, ttlSeconds = 60 * 60 * 24 * 7) {
  const { sessionSecret } = getEnv();
  if (!sessionSecret) {
    throw new Error('SESSION_SECRET is required to sign session tokens.');
  }
  const now = Math.floor(Date.now() / 1000);
  const fullPayload = {
    ...payload,
    iat: now,
    exp: now + ttlSeconds,
  };
  const encodedPayload = Buffer.from(JSON.stringify(fullPayload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', sessionSecret)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

export function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, signature] = parts;
  const { sessionSecret } = getEnv();
  if (!sessionSecret) return null;

  const expectedSig = crypto
    .createHmac('sha256', sessionSecret)
    .update(encodedPayload)
    .digest('base64url');

  const sigBuf = Buffer.from(signature, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function generatePKCE() {
  const codeVerifier = crypto.randomBytes(32).toString('base64url');
  const codeChallenge = crypto
    .createHash('sha256')
    .update(codeVerifier)
    .digest('base64url');
  return { codeVerifier, codeChallenge };
}

export function generateRandomId(bytes = 16) {
  return crypto.randomBytes(bytes).toString('hex');
}

export function computeEmailContentHash({
  to,
  cc = [],
  bcc = [],
  subject,
  message,
  threadId = null,
  inReplyTo = null,
  references = null,
}) {
  const normList = (arr) =>
    (Array.isArray(arr) ? arr : [])
      .map((s) => String(s || '').trim().toLowerCase())
      .filter(Boolean)
      .sort();

  const normalized = JSON.stringify({
    to: String(to || '').trim().toLowerCase(),
    cc: normList(cc),
    bcc: normList(bcc),
    subject: String(subject || '').trim(),
    message: String(message || '').replace(/\r\n/g, '\n').trim(),
    threadId: threadId ? String(threadId).trim() : '',
    inReplyTo: inReplyTo ? String(inReplyTo).trim() : '',
    references: references ? String(references).trim() : '',
  });
  return crypto.createHash('sha256').update(normalized, 'utf8').digest('hex');
}
