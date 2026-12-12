import crypto from 'node:crypto';
import dotenv from 'dotenv';

const isTestRunner =
  process.env.NODE_ENV === 'test' ||
  process.execArgv.includes('--test') ||
  process.argv.some((a) => a.endsWith('.test.js'));

if (!isTestRunner) {
  dotenv.config();
}

const isProd = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1';

// Ephemeral fallback secrets ONLY for local non-production convenience when .env is incomplete.
// In production, missing secrets cause explicit configuration errors rather than silent weak defaults.
const ephemeralSessionSecret = crypto.randomBytes(32).toString('hex');
const ephemeralEncKey = crypto.randomBytes(32).toString('hex');

if (!process.env.SESSION_SECRET && !isProd) {
  console.warn('[NovaAgent] SESSION_SECRET not set; using ephemeral dev secret.');
}
if (!process.env.TOKEN_ENCRYPTION_KEY && !isProd) {
  console.warn('[NovaAgent] TOKEN_ENCRYPTION_KEY not set; using ephemeral dev encryption key.');
}

function normalizeModelName(raw) {
  const value = (raw || 'gemini-3.5-flash-lite').trim();
  return value.startsWith('models/') ? value.slice('models/'.length) : value;
}

export function getEnv() {
  const sessionSecret = process.env.SESSION_SECRET || (isProd ? '' : ephemeralSessionSecret);
  const tokenEncryptionKey = process.env.TOKEN_ENCRYPTION_KEY || (isProd ? '' : ephemeralEncKey);

  return {
    isProd,
    port: Number(process.env.PORT || 3001),
    appUrl: (process.env.APP_URL || 'http://localhost:3001').replace(/\/+$/, ''),
    geminiApiKey: process.env.GEMINI_API_KEY || '',
    geminiModel: normalizeModelName(process.env.GEMINI_MODEL),
    mongodbUri: process.env.MONGODB_URI || '',
    googleClientId: process.env.GOOGLE_CLIENT_ID || '',
    googleClientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    googleRedirectUri:
      process.env.GOOGLE_REDIRECT_URI ||
      `${(process.env.APP_URL || 'http://localhost:3001').replace(/\/+$/, '')}/api/auth/google/callback`,
    sessionSecret,
    tokenEncryptionKey,
    approvalTtlMinutes: Number(process.env.APPROVAL_TTL_MINUTES || 30),
  };
}

export function getPublicCapabilities() {
  const env = getEnv();
  const missingConfig = [];
  if (!env.geminiApiKey) missingConfig.push('GEMINI_API_KEY');
  if (!env.mongodbUri) missingConfig.push('MONGODB_URI');
  if (!env.googleClientId) missingConfig.push('GOOGLE_CLIENT_ID');
  if (!env.googleClientSecret) missingConfig.push('GOOGLE_CLIENT_SECRET');
  if (!env.sessionSecret) missingConfig.push('SESSION_SECRET');
  if (!env.tokenEncryptionKey) missingConfig.push('TOKEN_ENCRYPTION_KEY');

  return {
    geminiConfigured: Boolean(env.geminiApiKey),
    geminiModel: env.geminiModel,
    mongodbConfigured: Boolean(env.mongodbUri),
    googleOAuthConfigured: Boolean(
      env.googleClientId && env.googleClientSecret && env.googleRedirectUri
    ),
    googleRedirectUri: env.googleRedirectUri,
    appUrl: env.appUrl,
    sessionConfigured: Boolean(env.sessionSecret),
    encryptionConfigured: Boolean(env.tokenEncryptionKey),
    missingConfig,
  };
}
