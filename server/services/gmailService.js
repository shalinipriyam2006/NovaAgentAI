import { getEnv } from '../config/env.js';
import { decryptSecret, encryptSecret } from './crypto.js';
import { storage } from './storageService.js';
import { hasHeaderInjection } from './validation.js';

// Minimum necessary Gmail scopes for V2.0:
// - gmail.readonly: list/search/read messages & threads (never deletes or modifies)
// - gmail.compose: create drafts and send approved emails
export const REQUIRED_GMAIL_SCOPES = [
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.compose',
];

export const GOOGLE_OAUTH_SCOPES = [
  'openid',
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/userinfo.profile',
  ...REQUIRED_GMAIL_SCOPES,
];

export class GmailServiceError extends Error {
  constructor(message, statusCode = 502, code = 'GMAIL_ERROR', requiresReconnect = false) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.requiresReconnect = requiresReconnect;
  }
}

export function hasRequiredGmailScopes(scopeString = '') {
  if (!scopeString) return false;
  const granted = new Set(String(scopeString).split(/\s+/).filter(Boolean));
  return REQUIRED_GMAIL_SCOPES.every((reqScope) => granted.has(reqScope));
}

export function buildGoogleAuthUrl({ state, codeChallenge }) {
  const env = getEnv();
  if (!env.googleClientId || !env.googleRedirectUri) {
    throw new GmailServiceError(
      'Google OAuth is not configured on the server.',
      503,
      'OAUTH_NOT_CONFIGURED'
    );
  }

  const params = new URLSearchParams({
    client_id: env.googleClientId,
    redirect_uri: env.googleRedirectUri,
    response_type: 'code',
    scope: GOOGLE_OAUTH_SCOPES.join(' '),
    access_type: 'offline',
    prompt: 'consent',
    include_granted_scopes: 'true',
    state,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
  });

  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

export async function exchangeCodeForTokens({ code, codeVerifier }) {
  const env = getEnv();
  const body = new URLSearchParams({
    code,
    client_id: env.googleClientId,
    client_secret: env.googleClientSecret,
    redirect_uri: env.googleRedirectUri,
    grant_type: 'authorization_code',
    code_verifier: codeVerifier,
  });

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  const data = await res.json();
  if (!res.ok) {
    const errMsg = data.error_description || data.error || 'Failed to exchange Google OAuth code.';
    throw new GmailServiceError(errMsg, 401, 'OAUTH_TOKEN_EXCHANGE_FAILED', true);
  }
  return data;
}

export async function fetchGoogleUserProfile(accessToken) {
  const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const data = await res.json();
  if (!res.ok || !data.sub || !data.email) {
    throw new GmailServiceError(
      'Unable to fetch verified Google account profile.',
      401,
      'GOOGLE_PROFILE_FAILED',
      true
    );
  }
  return data;
}

async function refreshGoogleAccessToken(user) {
  const env = getEnv();
  if (!user.encryptedRefreshToken) {
    await storage.updateUserTokenStatus(user.id, 'expired').catch(() => {});
    throw new GmailServiceError(
      'Google authorization expired and no refresh token is stored. Please reconnect your Google account.',
      401,
      'MISSING_REFRESH_TOKEN',
      true
    );
  }

  const refreshToken = decryptSecret(user.encryptedRefreshToken);
  const body = new URLSearchParams({
    client_id: env.googleClientId,
    client_secret: env.googleClientSecret,
    refresh_token: refreshToken,
    grant_type: 'refresh_token',
  });

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  const data = await res.json();
  if (!res.ok || !data.access_token) {
    await storage.updateUserTokenStatus(user.id, 'revoked').catch(() => {});
    throw new GmailServiceError(
      'Google authorization expired or was revoked. Please sign in with Google again.',
      401,
      'OAUTH_REVOKED_OR_EXPIRED',
      true
    );
  }

  const expiresInSec = Number(data.expires_in || 3500);
  const tokenExpiry = new Date(Date.now() + expiresInSec * 1000);
  await storage.updateUserTokens(user.id, {
    encryptedAccessToken: encryptSecret(data.access_token),
    tokenExpiry,
    encryptedRefreshToken: data.refresh_token ? encryptSecret(data.refresh_token) : undefined,
    tokenStatus: 'active',
  });

  return data.access_token;
}

export async function getValidGmailAccessToken(userId) {
  const user = await storage.getUserById(userId);
  if (!user) {
    throw new GmailServiceError(
      'Authenticated user record not found. Please reconnect Google.',
      401,
      'USER_NOT_FOUND',
      true
    );
  }

  if (user.oauthScope && !hasRequiredGmailScopes(user.oauthScope)) {
    await storage.updateUserTokenStatus(user.id, 'insufficient_scope').catch(() => {});
    throw new GmailServiceError(
      'Additional Gmail permissions are required to read and compose emails. Please click Reconnect Gmail to grant the updated scopes.',
      403,
      'INSUFFICIENT_SCOPES',
      true
    );
  }

  const nowPlusBuffer = Date.now() + 60 * 1000;
  const expiryMs = user.tokenExpiry ? new Date(user.tokenExpiry).getTime() : 0;

  if (user.encryptedAccessToken && expiryMs > nowPlusBuffer) {
    return decryptSecret(user.encryptedAccessToken);
  }

  return refreshGoogleAccessToken(user);
}

function classifyGmailError(status, data) {
  const reason = data?.error?.message || `Gmail API request failed (${status})`;
  const errorReasons = (data?.error?.errors || []).map((e) => e.reason);

  if (status === 401) {
    return new GmailServiceError(
      'Your Google session has expired. Please reconnect your Gmail account.',
      401,
      'GMAIL_UNAUTHORIZED',
      true
    );
  }
  if (status === 403) {
    if (errorReasons.includes('accessNotConfigured') || /has not been used in project/i.test(reason)) {
      return new GmailServiceError(
        'Gmail API is not enabled in the Google Cloud project. Enable Gmail API in Google Cloud Console.',
        503,
        'GMAIL_API_DISABLED',
        false
      );
    }
    if (
      errorReasons.includes('insufficientPermissions') ||
      /insufficient permission|scopes/i.test(reason)
    ) {
      return new GmailServiceError(
        'Gmail permissions are incomplete. Please reconnect your Google account and approve both Gmail read and compose access.',
        403,
        'INSUFFICIENT_SCOPES',
        true
      );
    }
    return new GmailServiceError(`Gmail permission denied: ${reason}`, 403, 'GMAIL_FORBIDDEN', true);
  }
  if (status === 429 || errorReasons.includes('rateLimitExceeded')) {
    return new GmailServiceError(
      'Gmail API rate limit reached. Please wait a moment and try again.',
      429,
      'GMAIL_RATE_LIMIT',
      false
    );
  }
  if (status === 404) {
    return new GmailServiceError('Email message or draft not found in Gmail.', 404, 'NOT_FOUND');
  }
  return new GmailServiceError(reason, status >= 400 && status < 600 ? status : 502, 'GMAIL_API_ERROR');
}

async function gmailFetch({ userId, path, method = 'GET', query = null, body = null }) {
  let accessToken = await getValidGmailAccessToken(userId);
  const qs = query ? `?${new URLSearchParams(query).toString()}` : '';
  const url = `https://gmail.googleapis.com/gmail/v1/users/me/${path}${qs}`;

  const doRequest = (token) =>
    fetch(url, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
      signal: AbortSignal.timeout(15000),
    });

  let res = await doRequest(accessToken);

  if (res.status === 401) {
    const user = await storage.getUserById(userId);
    accessToken = await refreshGoogleAccessToken(user);
    res = await doRequest(accessToken);
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw classifyGmailError(res.status, data);
  }
  return data;
}

function encodeMimeSubject(subject) {
  const clean = String(subject || '').replace(/[\r\n]+/g, ' ').trim();
  if (/^[\x20-\x7E]*$/.test(clean)) {
    return clean;
  }
  return `=?UTF-8?B?${Buffer.from(clean, 'utf8').toString('base64')}?=`;
}

export function buildRawMimeMessage({
  to,
  cc = [],
  bcc = [],
  subject,
  message,
  inReplyTo = null,
  references = null,
}) {
  if (hasHeaderInjection(to) || hasHeaderInjection(subject)) {
    throw new GmailServiceError('Invalid newline characters detected in email headers.', 400);
  }

  const headers = [`To: ${to.trim()}`];
  if (Array.isArray(cc) && cc.length > 0) {
    headers.push(`Cc: ${cc.join(', ')}`);
  }
  if (Array.isArray(bcc) && bcc.length > 0) {
    headers.push(`Bcc: ${bcc.join(', ')}`);
  }
  headers.push(`Subject: ${encodeMimeSubject(subject)}`);
  if (inReplyTo && !hasHeaderInjection(inReplyTo)) {
    headers.push(`In-Reply-To: ${inReplyTo}`);
  }
  if (references && !hasHeaderInjection(references)) {
    headers.push(`References: ${references}`);
  }
  headers.push('MIME-Version: 1.0');
  headers.push('Content-Type: text/plain; charset="UTF-8"');
  headers.push('Content-Transfer-Encoding: 8bit');

  const lines = [...headers, '', String(message || '').replace(/\r\n/g, '\n')];
  return Buffer.from(lines.join('\r\n'), 'utf8').toString('base64url');
}

function decodeBase64Url(str = '') {
  if (!str) return '';
  const normalized = str.replace(/-/g, '+').replace(/_/g, '/');
  return Buffer.from(normalized, 'base64').toString('utf8');
}

function extractHeadersMap(headers = []) {
  const map = {};
  for (const h of headers) {
    if (h?.name) {
      map[h.name.toLowerCase()] = h.value || '';
    }
  }
  return map;
}

function extractMimeBodies(payload) {
  let textBody = '';
  let htmlBody = '';

  function walk(part) {
    if (!part) return;
    const mime = (part.mimeType || '').toLowerCase();
    if (part.body?.data) {
      const decoded = decodeBase64Url(part.body.data);
      if (mime === 'text/plain' && !textBody) {
        textBody = decoded;
      } else if (mime === 'text/html' && !htmlBody) {
        htmlBody = decoded;
      }
    }
    if (Array.isArray(part.parts)) {
      for (const child of part.parts) {
        walk(child);
      }
    }
  }

  walk(payload);
  return { textBody, htmlBody };
}

function stripHtmlToPlainText(html = '') {
  return String(html)
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function extractSenderEmail(fromHeader = '') {
  const match = String(fromHeader).match(/<([^>]+)>/);
  if (match && match[1]) return match[1].trim().toLowerCase();
  const simple = String(fromHeader).trim().toLowerCase();
  return simple.includes('@') ? simple : '';
}

function normalizeGmailMessage(rawMsg, includeFullBody = false) {
  const headers = extractHeadersMap(rawMsg?.payload?.headers || []);
  const labels = rawMsg?.labelIds || [];
  const { textBody, htmlBody } = includeFullBody
    ? extractMimeBodies(rawMsg?.payload)
    : { textBody: '', htmlBody: '' };

  const plainBody = textBody || (htmlBody ? stripHtmlToPlainText(htmlBody) : '');

  return {
    id: rawMsg.id,
    threadId: rawMsg.threadId || null,
    from: headers.from || 'Unknown sender',
    fromEmail: extractSenderEmail(headers.from || ''),
    to: headers.to || '',
    cc: headers.cc || '',
    subject: headers.subject || '(No Subject)',
    date: headers.date || (rawMsg.internalDate ? new Date(Number(rawMsg.internalDate)).toISOString() : ''),
    internalDate: rawMsg.internalDate ? Number(rawMsg.internalDate) : Date.now(),
    messageIdHeader: headers['message-id'] || null,
    references: headers.references || null,
    snippet: rawMsg.snippet || '',
    isUnread: labels.includes('UNREAD'),
    isImportant: labels.includes('IMPORTANT'),
    labels,
    ...(includeFullBody
      ? {
          textBody: plainBody,
          htmlBody: htmlBody || null,
        }
      : {}),
  };
}

export async function listGmailMessages({
  userId,
  query = 'in:inbox',
  maxResults = 15,
  pageToken = null,
  labelIds = null,
}) {
  const params = {
    maxResults: String(Math.min(Math.max(Number(maxResults) || 15, 1), 30)),
  };
  if (query) params.q = query;
  if (pageToken) params.pageToken = pageToken;

  const listData = await gmailFetch({
    userId,
    path: labelIds ? `messages?labelIds=${encodeURIComponent(labelIds)}` : 'messages',
    query: params,
  });

  const stubs = listData.messages || [];
  if (stubs.length === 0) {
    return {
      messages: [],
      nextPageToken: listData.nextPageToken || null,
      resultSizeEstimate: listData.resultSizeEstimate || 0,
    };
  }

  const fullMeta = await Promise.all(
    stubs.map((stub) =>
      gmailFetch({
        userId,
        path: `messages/${encodeURIComponent(stub.id)}`,
        query: { format: 'metadata' },
      }).catch(() => null)
    )
  );

  return {
    messages: fullMeta.filter(Boolean).map((m) => normalizeGmailMessage(m, false)),
    nextPageToken: listData.nextPageToken || null,
    resultSizeEstimate: listData.resultSizeEstimate || stubs.length,
  };
}

export async function getGmailMessage({ userId, messageId }) {
  if (!messageId) {
    throw new GmailServiceError('Gmail message ID is required.', 400, 'MISSING_MESSAGE_ID');
  }
  const raw = await gmailFetch({
    userId,
    path: `messages/${encodeURIComponent(messageId)}`,
    query: { format: 'full' },
  });
  return normalizeGmailMessage(raw, true);
}

export async function listGmailDrafts({ userId, maxResults = 15, pageToken = null }) {
  const query = { maxResults: String(Math.min(Math.max(Number(maxResults) || 15, 1), 30)) };
  if (pageToken) query.pageToken = pageToken;

  const listData = await gmailFetch({ userId, path: 'drafts', query });
  const stubs = listData.drafts || [];
  if (!stubs.length) {
    return { drafts: [], nextPageToken: listData.nextPageToken || null };
  }

  const details = await Promise.all(
    stubs.map((d) =>
      gmailFetch({
        userId,
        path: `drafts/${encodeURIComponent(d.id)}`,
        query: { format: 'full' },
      }).catch(() => null)
    )
  );

  return {
    drafts: details
      .filter(Boolean)
      .map((d) => ({
        gmailDraftId: d.id,
        ...normalizeGmailMessage(d.message, true),
      })),
    nextPageToken: listData.nextPageToken || null,
  };
}

export async function getGmailStats({ userId }) {
  const [inboxLabel, unreadLabel, sentLabel, draftsList] = await Promise.all([
    gmailFetch({ userId, path: 'labels/INBOX' }).catch(() => null),
    gmailFetch({ userId, path: 'labels/UNREAD' }).catch(() => null),
    gmailFetch({ userId, path: 'labels/SENT' }).catch(() => null),
    gmailFetch({ userId, path: 'drafts', query: { maxResults: '1' } }).catch(() => null),
  ]);

  return {
    inboxTotal: inboxLabel?.messagesTotal ?? null,
    unreadCount: unreadLabel?.messagesUnread ?? inboxLabel?.messagesUnread ?? null,
    sentTotal: sentLabel?.messagesTotal ?? null,
    draftsCount: draftsList?.resultSizeEstimate ?? null,
    source: 'gmail-live',
  };
}

export async function createGmailDraft({
  userId,
  to,
  cc = [],
  bcc = [],
  subject,
  message,
  threadId = null,
  inReplyTo = null,
  references = null,
}) {
  const raw = buildRawMimeMessage({ to, cc, bcc, subject, message, inReplyTo, references });
  const messagePayload = { raw };
  if (threadId) messagePayload.threadId = threadId;

  const data = await gmailFetch({
    userId,
    path: 'drafts',
    method: 'POST',
    body: { message: messagePayload },
  });
  return {
    gmailDraftId: data.id,
    messageId: data.message?.id || null,
    threadId: data.message?.threadId || threadId || null,
  };
}

export async function sendGmailMessage({
  userId,
  to,
  cc = [],
  bcc = [],
  subject,
  message,
  threadId = null,
  inReplyTo = null,
  references = null,
}) {
  const raw = buildRawMimeMessage({ to, cc, bcc, subject, message, inReplyTo, references });
  const body = { raw };
  if (threadId) body.threadId = threadId;

  const data = await gmailFetch({
    userId,
    path: 'messages/send',
    method: 'POST',
    body,
  });
  if (!data?.id) {
    throw new GmailServiceError('Gmail API did not return a confirmed message ID.', 502);
  }
  return {
    gmailMessageId: data.id,
    threadId: data.threadId || threadId || null,
  };
}
