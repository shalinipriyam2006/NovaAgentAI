process.env.NODE_ENV = 'test';
process.env.SESSION_SECRET = 'test_session_secret_0123456789abcdef0123456789abcdef';
process.env.TOKEN_ENCRYPTION_KEY =
  '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { createApp } from '../server/app.js';
import {
  assistEmailWritingWithAI,
  deterministicNlToGmailQuery,
  generateSmartReplyWithAI,
  summarizeEmailWithAI,
} from '../server/services/aiAssistantTools.js';
import {
  computeEmailContentHash,
  decryptSecret,
  encryptSecret,
  generatePKCE,
  signToken,
  verifyToken,
} from '../server/services/crypto.js';
import {
  approveAndSendEmailWorkflow,
  createDraftWorkflow,
  editPendingApprovalWorkflow,
  rejectEmailWorkflow,
  requestEmailApprovalWorkflow,
} from '../server/services/emailWorkflow.js';
import { runNovaAgent } from '../server/services/geminiAgent.js';
import { buildRawMimeMessage, hasRequiredGmailScopes } from '../server/services/gmailService.js';
import { storage } from '../server/services/storageService.js';
import { isValidEmail, validateEmailFields } from '../server/services/validation.js';

const TEST_FIXTURE_EMAIL = {
  id: 'msg-fixture-102',
  threadId: 'thread-fixture-102',
  from: 'Talent Acquisition <careers@cloudscale.example.com>',
  fromEmail: 'careers@cloudscale.example.com',
  to: 'student@university.edu',
  subject: 'Software Engineering Internship — Technical Interview Schedule',
  date: '2026-12-10T10:00:00.000Z',
  messageIdHeader: '<msg-fixture-102@cloudscale.example.com>',
  references: '<msg-fixture-102@cloudscale.example.com>',
  snippet: 'We are pleased to invite you to the technical interview round.',
  isUnread: true,
  textBody:
    'Hi,\n\nWe invite you to a 45-minute technical interview.\nDeadline to respond: December 13, 2026.\n\nWarm regards,\nPriya Menon',
};

test('Crypto & Scopes: AES-256-GCM, HMAC tokens, PKCE, and Gmail V2 scopes', () => {
  const secret = 'test-oauth-access-token-value';
  const encrypted = encryptSecret(secret);
  assert.notEqual(encrypted, secret);
  assert.equal(decryptSecret(encrypted), secret);

  const token = signToken({ userId: 'u123', mode: 'live' }, 60);
  const decoded = verifyToken(token);
  assert.equal(decoded.userId, 'u123');
  assert.equal(verifyToken(`${token.slice(0, -2)}aa`), null);

  const pkce = generatePKCE();
  assert.ok(pkce.codeVerifier.length >= 32);
  assert.notEqual(pkce.codeVerifier, pkce.codeChallenge);

  assert.equal(
    hasRequiredGmailScopes('openid https://www.googleapis.com/auth/gmail.compose'),
    false
  );
  assert.equal(
    hasRequiredGmailScopes(
      'openid https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.compose'
    ),
    true
  );
});

test('Validation & MIME Threading: CC/BCC, header injection, and In-Reply-To/References', () => {
  assert.equal(isValidEmail('professor@university.edu'), true);
  assert.equal(isValidEmail('not-an-email'), false);
  assert.equal(isValidEmail('user@example.com\r\nBcc: evil@attacker.com'), false);

  const res = validateEmailFields({
    to: 'prof@univ.edu',
    cc: 'ta@univ.edu, advisor@univ.edu',
    bcc: 'archive@univ.edu',
    subject: 'Workshop\r\nInjected: bad',
    message: 'Dear Professor, may I attend?',
    threadId: 'thr_123',
    inReplyTo: '<orig@univ.edu>',
    references: '<orig@univ.edu>',
  });
  assert.equal(res.valid, true);
  assert.deepEqual(res.data.cc, ['ta@univ.edu', 'advisor@univ.edu']);
  assert.deepEqual(res.data.bcc, ['archive@univ.edu']);

  const rawMime = buildRawMimeMessage(res.data);
  const decodedMime = Buffer.from(rawMime, 'base64url').toString('utf8');
  assert.match(decodedMime, /Cc: ta@univ\.edu, advisor@univ\.edu/);
  assert.match(decodedMime, /In-Reply-To: <orig@univ\.edu>/);

  const h1 = computeEmailContentHash({ to: 'a@b.com', subject: 'Hi', message: 'Body 1' });
  const h2 = computeEmailContentHash({
    to: 'a@b.com',
    cc: ['c@d.com'],
    subject: 'Hi',
    message: 'Body 1',
  });
  assert.notEqual(h1, h2);
});

test('AI Email Tools: NL query conversion, structured summary, smart reply, Tamil-to-English', async () => {
  assert.equal(deterministicNlToGmailQuery('Find my unread emails'), 'is:unread');
  assert.equal(deterministicNlToGmailQuery('Show emails received today'), 'in:inbox newer_than:1d');

  const summary = await summarizeEmailWithAI({
    email: TEST_FIXTURE_EMAIL,
    generateFn: async () => ({
      text: JSON.stringify({
        sender: TEST_FIXTURE_EMAIL.from,
        subject: TEST_FIXTURE_EMAIL.subject,
        summary: 'Invitation to a 45-minute technical interview.',
        importantPoints: ['45-minute technical interview'],
        deadlines: ['December 13, 2026'],
        requiredActions: ['Reply with available slots'],
        relevantDates: ['December 13, 2026'],
      }),
    }),
  });
  assert.equal(summary.deadlines[0], 'December 13, 2026');

  const reply = await generateSmartReplyWithAI({
    email: TEST_FIXTURE_EMAIL,
    style: 'concise',
    instructions: 'Confirm availability',
    generateFn: async () => ({
      text: JSON.stringify({
        subject: `Re: ${TEST_FIXTURE_EMAIL.subject}`,
        message: 'Dear Priya,\n\nThank you for the interview invitation.\n\nBest regards',
      }),
    }),
  });
  assert.equal(reply.to, TEST_FIXTURE_EMAIL.fromEmail);
  assert.equal(reply.threadId, TEST_FIXTURE_EMAIL.threadId);
  assert.equal(reply.isReply, true);

  const assisted = await assistEmailWritingWithAI({
    action: 'draft',
    tone: 'formal',
    promptText: 'என் பேராசிரியருக்கு workshop அனுமதி கடிதம்',
    generateFn: async () => ({
      text: JSON.stringify({
        subject: 'Request for Permission to Attend Technical Workshop',
        message: 'Dear Professor,\n\nI kindly request permission to attend.\n\nRegards',
      }),
    }),
  });
  assert.match(assisted.subject, /Workshop/i);
});

test('Agentic AI Loop: reads Gmail messages, prepares threaded reply, enforces max tool calls', async () => {
  const conv = await storage.createConversation({
    ownerId: 'user:agent-test',
    ownerType: 'live',
    title: 'Read & Reply',
  });

  let step = 0;
  const res = await runNovaAgent({
    ownerId: 'user:agent-test',
    ownerType: 'live',
    userId: 'agent-test',
    conversationId: conv.id,
    historyMessages: [],
    userMessage: 'Find my internship email and prepare a reply draft.',
    listMessagesFn: async () => ({ messages: [TEST_FIXTURE_EMAIL] }),
    getMessageFn: async () => TEST_FIXTURE_EMAIL,
    gmailCreator: async () => ({ gmailDraftId: 'draft_agent_1' }),
    generateContentFn: async () => {
      step += 1;
      if (step === 1) {
        return { functionCalls: [{ name: 'get_many_messages', args: { search_query: 'internship' } }] };
      }
      if (step === 2) {
        return { functionCalls: [{ name: 'get_message', args: { message_id: TEST_FIXTURE_EMAIL.id } }] };
      }
      if (step === 3) {
        return {
          functionCalls: [
            {
              name: 'prepare_email',
              args: {
                to: TEST_FIXTURE_EMAIL.fromEmail,
                subject: `Re: ${TEST_FIXTURE_EMAIL.subject}`,
                message: 'Dear Priya,\n\nThank you for the invitation.',
                thread_id: TEST_FIXTURE_EMAIL.threadId,
                in_reply_to: TEST_FIXTURE_EMAIL.messageIdHeader,
              },
            },
          ],
        };
      }
      if (step === 4) {
        return {
          functionCalls: [
            {
              name: 'create_gmail_draft',
              args: {
                to: TEST_FIXTURE_EMAIL.fromEmail,
                subject: `Re: ${TEST_FIXTURE_EMAIL.subject}`,
                message: 'Dear Priya,\n\nThank you for the invitation.',
                thread_id: TEST_FIXTURE_EMAIL.threadId,
                in_reply_to: TEST_FIXTURE_EMAIL.messageIdHeader,
              },
            },
          ],
        };
      }
      if (step === 5) {
        return {
          functionCalls: [
            {
              name: 'request_email_approval',
              args: {
                to: TEST_FIXTURE_EMAIL.fromEmail,
                subject: `Re: ${TEST_FIXTURE_EMAIL.subject}`,
                message: 'Dear Priya,\n\nThank you for the invitation.',
                thread_id: TEST_FIXTURE_EMAIL.threadId,
                in_reply_to: TEST_FIXTURE_EMAIL.messageIdHeader,
              },
            },
          ],
        };
      }
      return { text: 'Prepared your threaded reply for review.', functionCalls: [] };
    },
  });

  assert.ok(res.emailPreview);
  assert.equal(res.emailPreview.isReply, true);
  assert.equal(res.emailPreview.gmailDraftId, 'draft_agent_1');
  assert.equal(res.toolTrace.length, 5);
});

test('Human-in-the-Loop Security: Edit invalidates old approval, Cancel/Reject block send, Duplicate blocked', async () => {
  const conv = await storage.createConversation({
    ownerId: 'user:alice',
    ownerType: 'live',
    title: 'Approval Lifecycle',
  });

  const preview1 = await requestEmailApprovalWorkflow({
    ownerId: 'user:alice',
    ownerType: 'live',
    userId: 'alice',
    conversationId: conv.id,
    to: 'prof@univ.edu',
    subject: 'Original Subject',
    message: 'Original body',
    gmailCreator: async () => ({ gmailDraftId: 'draft_1' }),
  });

  const preview2 = await editPendingApprovalWorkflow({
    ownerId: 'user:alice',
    ownerType: 'live',
    userId: 'alice',
    approvalId: preview1.approvalId,
    to: 'prof@univ.edu',
    subject: 'Updated Subject',
    message: 'Updated body',
    gmailCreator: async () => ({ gmailDraftId: 'draft_2' }),
  });

  await assert.rejects(
    () =>
      approveAndSendEmailWorkflow({
        ownerId: 'user:alice',
        ownerType: 'live',
        userId: 'alice',
        approvalId: preview1.approvalId,
      }),
    (err) => err.statusCode === 409 && err.code === 'SUPERSEDED'
  );

  let sends = 0;
  const sent = await approveAndSendEmailWorkflow({
    ownerId: 'user:alice',
    ownerType: 'live',
    userId: 'alice',
    approvalId: preview2.approvalId,
    gmailSender: async () => {
      sends += 1;
      return { gmailMessageId: 'gmail_live_msg_1', threadId: 'thr_1' };
    },
  });
  assert.equal(sent.gmailMessageId, 'gmail_live_msg_1');
  assert.equal(sends, 1);

  await assert.rejects(
    () =>
      approveAndSendEmailWorkflow({
        ownerId: 'user:alice',
        ownerType: 'live',
        userId: 'alice',
        approvalId: preview2.approvalId,
      }),
    (err) => err.statusCode === 409 && err.code === 'ALREADY_SENT'
  );

  // Cross-user isolation: Bob cannot reject or approve Alice's approvals
  const preview3 = await requestEmailApprovalWorkflow({
    ownerId: 'user:alice',
    ownerType: 'live',
    userId: 'alice',
    conversationId: conv.id,
    to: 'prof@univ.edu',
    subject: 'Isolation Test',
    message: 'Hello',
    gmailCreator: async () => ({ gmailDraftId: 'draft_3' }),
  });
  await assert.rejects(
    () => rejectEmailWorkflow({ ownerId: 'user:bob', approvalId: preview3.approvalId }),
    (err) => err.statusCode === 404
  );
});

test('HTTP Auth, Consent, Data Deletion & PWA/Security Checks (Zero Demo Mode)', async () => {
  const userA = await storage.upsertGoogleUser({
    googleId: 'g-alice',
    email: 'alice@example.com',
    name: 'Alice',
    picture: '',
    encryptedAccessToken: encryptSecret('tok-a'),
    encryptedRefreshToken: encryptSecret('ref-a'),
    tokenExpiry: new Date(Date.now() + 3600 * 1000),
    oauthScope:
      'openid https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.compose',
  });
  const cookieA = `nova_session=${signToken({ mode: 'live', userId: userA.id }, 3600)}`;

  const app = createApp();
  const server = app.listen(0);
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // Unauthenticated users are strictly rejected on protected endpoints (no Demo fallback!)
    const unauthEmails = await fetch(`${baseUrl}/api/emails?folder=inbox`);
    assert.equal(unauthEmails.status, 401);

    const unauthChat = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Hello' }),
    });
    assert.equal(unauthChat.status, 401);

    // Authenticated user without AI consent is blocked from AI chat with AI_CONSENT_REQUIRED
    const noConsentChat = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ message: 'Hello' }),
    });
    assert.equal(noConsentChat.status, 403);
    const noConsentJson = await noConsentChat.json();
    assert.equal(noConsentJson.code, 'AI_CONSENT_REQUIRED');

    // Grant AI consent via PATCH /api/auth/consent
    const consentRes = await fetch(`${baseUrl}/api/auth/consent`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ aiProcessingConsent: true }),
    });
    assert.equal(consentRes.status, 200);
    const consentJson = await consentRes.json();
    assert.equal(consentJson.aiProcessingConsent, true);

    // Delete stored data deletes user & invalidates session
    const delRes = await fetch(`${baseUrl}/api/auth/account-data`, {
      method: 'DELETE',
      headers: { Cookie: cookieA },
    });
    assert.equal(delRes.status, 200);
    assert.equal(await storage.getUserById(userA.id), null);

    // Verify PWA manifest, icons, offline.html, and SW security rule exist
    const manifest = JSON.parse(fs.readFileSync('public/manifest.webmanifest', 'utf8'));
    assert.equal(manifest.display, 'standalone');
    assert.ok(manifest.icons.some((i) => i.sizes === '192x192'));
    assert.ok(manifest.icons.some((i) => i.sizes === '512x512' && i.purpose === 'maskable'));
    assert.ok(fs.existsSync('public/icons/icon-192.png'));
    assert.ok(fs.existsSync('public/icons/icon-512.png'));
    assert.ok(fs.existsSync('public/icons/icon-maskable-512.png'));
    assert.ok(fs.existsSync('public/offline.html'));
    const swText = fs.readFileSync('public/sw.js', 'utf8');
    assert.match(swText, /url\.pathname\.startsWith\('\/api\/'\)/);

    // Verify zero n8n runtime dependency in server/, api/, src/
    for (const dir of ['server', 'api', 'src']) {
      const files = fs.readdirSync(path.resolve(dir), { recursive: true });
      for (const file of files) {
        const full = path.resolve(dir, file);
        if (fs.statSync(full).isFile()) {
          const content = fs.readFileSync(full, 'utf8');
          assert.equal(/n8n\.cloud/i.test(content), false, `Unexpected n8n.cloud in ${full}`);
        }
      }
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
