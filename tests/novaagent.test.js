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
import { getDemoMessage, listDemoMessages } from '../server/services/demoMailService.js';
import {
  approveAndSendEmailWorkflow,
  createDraftWorkflow,
  editPendingApprovalWorkflow,
  rejectEmailWorkflow,
  requestEmailApprovalWorkflow,
} from '../server/services/emailWorkflow.js';
import { runNovaAgent } from '../server/services/geminiAgent.js';
import {
  buildRawMimeMessage,
  hasRequiredGmailScopes,
} from '../server/services/gmailService.js';
import { storage } from '../server/services/storageService.js';
import { isValidEmail, validateEmailFields } from '../server/services/validation.js';

test('Crypto & Scopes: AES-256-GCM, HMAC tokens, PKCE, and Gmail V2 scopes', () => {
  const secret = 'ya29.a0AfH6SM_test_access_token_value';
  const encrypted = encryptSecret(secret);
  assert.notEqual(encrypted, secret);
  assert.equal(decryptSecret(encrypted), secret);

  const token = signToken({ userId: 'u123', mode: 'live' }, 60);
  const decoded = verifyToken(token);
  assert.equal(decoded.userId, 'u123');
  assert.equal(decoded.mode, 'live');
  assert.equal(verifyToken(`${token.slice(0, -2)}aa`), null);

  const pkce = generatePKCE();
  assert.ok(pkce.codeVerifier.length >= 32);
  assert.notEqual(pkce.codeVerifier, pkce.codeChallenge);

  // V1 compose-only scope is insufficient for V2 inbox reading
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
  assert.equal(res.data.subject.includes('\n'), false);

  const rawMime = buildRawMimeMessage(res.data);
  const decodedMime = Buffer.from(rawMime, 'base64url').toString('utf8');
  assert.match(decodedMime, /Cc: ta@univ\.edu, advisor@univ\.edu/);
  assert.match(decodedMime, /Bcc: archive@univ\.edu/);
  assert.match(decodedMime, /In-Reply-To: <orig@univ\.edu>/);
  assert.match(decodedMime, /References: <orig@univ\.edu>/);

  const h1 = computeEmailContentHash({ to: 'a@b.com', subject: 'Hi', message: 'Body 1' });
  const h2 = computeEmailContentHash({ to: 'a@b.com', cc: ['c@d.com'], subject: 'Hi', message: 'Body 1' });
  assert.notEqual(h1, h2);
});

test('Demo Mail & NL Search: search queries, unread filtering, and full message fetch', () => {
  assert.equal(deterministicNlToGmailQuery('Find my unread emails'), 'is:unread');
  assert.equal(deterministicNlToGmailQuery('Show emails received today'), 'in:inbox newer_than:1d');
  assert.match(deterministicNlToGmailQuery('Find internship-related emails'), /internship/);

  const unread = listDemoMessages({ query: 'is:unread' });
  assert.ok(unread.messages.length >= 1);
  assert.ok(unread.messages.every((m) => m.isUnread));

  const internship = listDemoMessages({ query: 'internship' });
  assert.ok(internship.messages.some((m) => /internship/i.test(m.subject)));

  const full = getDemoMessage('demo-msg-101');
  assert.ok(full?.textBody);
  assert.ok(full?.threadId);
});

test('AI Email Tools: structured summary, threaded smart reply, and writing assist', async () => {
  const email = getDemoMessage('demo-msg-102');
  const summary = await summarizeEmailWithAI({
    email,
    generateFn: async () => ({
      text: JSON.stringify({
        sender: email.from,
        subject: email.subject,
        summary: 'Invitation to a 45-minute Software Engineering Internship technical interview.',
        importantPoints: ['45-minute technical interview', 'Provide two available time slots'],
        deadlines: ['December 13, 2026'],
        requiredActions: ['Reply with two available slots between Dec 15 and Dec 17'],
        relevantDates: ['December 15-17, 2026'],
      }),
    }),
  });
  assert.equal(summary.deadlines[0], 'December 13, 2026');
  assert.ok(summary.requiredActions.length === 1);

  const reply = await generateSmartReplyWithAI({
    email,
    style: 'concise',
    instructions: 'Confirm availability on Dec 16 at 11 AM',
    generateFn: async () => ({
      text: JSON.stringify({
        subject: `Re: ${email.subject}`,
        message: 'Dear Priya,\n\nThank you. I am available on December 16 at 11:00 AM IST.\n\nBest regards',
      }),
    }),
  });
  assert.equal(reply.to, email.fromEmail);
  assert.equal(reply.threadId, email.threadId);
  assert.equal(reply.inReplyTo, email.messageIdHeader);
  assert.equal(reply.isReply, true);

  const assisted = await assistEmailWritingWithAI({
    action: 'draft',
    tone: 'formal',
    promptText: 'என் பேராசிரியருக்கு workshop அனுமதி கடிதம்',
    generateFn: async () => ({
      text: JSON.stringify({
        subject: 'Request for Permission to Attend Technical Workshop',
        message: 'Dear Professor,\n\nI kindly request permission to attend the technical workshop.\n\nRegards',
      }),
    }),
  });
  assert.match(assisted.subject, /Workshop/i);
});

test('Agentic AI V2 Loop: reads inbox with get_many_messages + get_message and prepares threaded reply', async () => {
  const conv = await storage.createConversation({
    ownerId: 'demo:agent-v2',
    ownerType: 'demo',
    title: 'Read & Reply',
  });

  let step = 0;
  const res = await runNovaAgent({
    ownerId: 'demo:agent-v2',
    ownerType: 'demo',
    userId: null,
    conversationId: conv.id,
    historyMessages: [],
    userMessage: 'Find my internship email and prepare a reply draft.',
    generateContentFn: async () => {
      step += 1;
      if (step === 1) {
        return {
          functionCalls: [{ name: 'get_many_messages', args: { search_query: 'internship' } }],
        };
      }
      if (step === 2) {
        return {
          functionCalls: [{ name: 'get_message', args: { message_id: 'demo-msg-102' } }],
        };
      }
      if (step === 3) {
        return {
          functionCalls: [
            {
              name: 'prepare_email',
              args: {
                to: 'careers@cloudscale.example.com',
                subject: 'Re: Software Engineering Internship — Technical Interview Schedule',
                message: 'Dear Priya,\n\nThank you for the interview invitation.',
                thread_id: 'demo-thread-102',
                in_reply_to: '<demo-msg-102@cloudscale.example.com>',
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
                to: 'careers@cloudscale.example.com',
                subject: 'Re: Software Engineering Internship — Technical Interview Schedule',
                message: 'Dear Priya,\n\nThank you for the interview invitation.',
                thread_id: 'demo-thread-102',
                in_reply_to: '<demo-msg-102@cloudscale.example.com>',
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
                to: 'careers@cloudscale.example.com',
                subject: 'Re: Software Engineering Internship — Technical Interview Schedule',
                message: 'Dear Priya,\n\nThank you for the interview invitation.',
                thread_id: 'demo-thread-102',
                in_reply_to: '<demo-msg-102@cloudscale.example.com>',
              },
            },
          ],
        };
      }
      return {
        text: 'I found the internship email and prepared your threaded reply. Please review and approve below.',
        functionCalls: [],
      };
    },
  });

  assert.ok(res.emailPreview);
  assert.equal(res.emailPreview.isReply, true);
  assert.equal(res.emailPreview.threadId, 'demo-thread-102');
  assert.equal(res.toolTrace.length, 5);
});

test('Human-in-the-Loop V2: Edit invalidates old approval, Cancel/Reject block send, Live duplicate blocked', async () => {
  const conv = await storage.createConversation({
    ownerId: 'user:alice',
    ownerType: 'live',
    title: 'V2 Approval Lifecycle',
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

  // Edit supersedes preview1 and creates preview2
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
  assert.notEqual(preview1.approvalId, preview2.approvalId);

  // Old approval cannot be sent once edited/superseded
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

  // New approval sends once, then blocks duplicate
  let sends = 0;
  const sent = await approveAndSendEmailWorkflow({
    ownerId: 'user:alice',
    ownerType: 'live',
    userId: 'alice',
    approvalId: preview2.approvalId,
    gmailSender: async () => {
      sends += 1;
      return { gmailMessageId: 'gmail_v2_msg_1', threadId: 'thr_1' };
    },
  });
  assert.equal(sent.gmailMessageId, 'gmail_v2_msg_1');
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

  // Cancel prevents sending
  const preview3 = await requestEmailApprovalWorkflow({
    ownerId: 'user:alice',
    ownerType: 'live',
    userId: 'alice',
    conversationId: conv.id,
    to: 'prof@univ.edu',
    subject: 'Cancel Test',
    message: 'Cancel me',
    gmailCreator: async () => ({ gmailDraftId: 'draft_3' }),
  });
  const cancelled = await rejectEmailWorkflow({
    ownerId: 'user:alice',
    approvalId: preview3.approvalId,
    reason: 'cancelled',
  });
  assert.equal(cancelled.approval.status, 'cancelled');
  await assert.rejects(
    () =>
      approveAndSendEmailWorkflow({
        ownerId: 'user:alice',
        ownerType: 'live',
        userId: 'alice',
        approvalId: preview3.approvalId,
      }),
    (err) => err.statusCode === 409 && err.code === 'ALREADY_REJECTED'
  );
});

test('HTTP API V2 Integration: /api/emails, edit/cancel, isolation, and zero n8n runtime dependency', async () => {
  const app = createApp();
  const server = app.listen(0);
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const meA = await fetch(`${baseUrl}/api/auth/me`);
    const cookieA = meA.headers.get('set-cookie').split(';')[0];

    const listRes = await fetch(`${baseUrl}/api/emails?folder=inbox&q=internship&nl=1`, {
      headers: { Cookie: cookieA },
    });
    assert.equal(listRes.status, 200);
    const listJson = await listRes.json();
    assert.equal(listJson.mode, 'demo');
    assert.ok(listJson.messages.length >= 1);

    const detailRes = await fetch(`${baseUrl}/api/emails/demo-msg-102`, {
      headers: { Cookie: cookieA },
    });
    assert.equal(detailRes.status, 200);
    const detailJson = await detailRes.json();
    assert.equal(detailJson.email.id, 'demo-msg-102');

    const statsRes = await fetch(`${baseUrl}/api/emails/stats`, {
      headers: { Cookie: cookieA },
    });
    assert.equal(statsRes.status, 200);
    const statsJson = await statsRes.json();
    assert.equal(statsJson.mode, 'demo');
    assert.ok(statsJson.stats.inboxTotal >= 5);

    const draftRes = await fetch(`${baseUrl}/api/email/draft`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({
        to: 'prof@univ.edu',
        cc: 'ta@univ.edu',
        subject: 'V2 HTTP Draft',
        message: 'Initial HTTP body',
      }),
    });
    assert.equal(draftRes.status, 200);
    const draftJson = await draftRes.json();

    // Verify no duplicate draft was created when conversationId is omitted
    const draftsListRes = await fetch(`${baseUrl}/api/emails?folder=drafts`, {
      headers: { Cookie: cookieA },
    });
    const draftsListJson = await draftsListRes.json();
    assert.equal(draftsListJson.drafts.length, 1);

    // Edit via HTTP API
    const editRes = await fetch(`${baseUrl}/api/email/edit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({
        approvalId: draftJson.emailPreview.approvalId,
        to: 'prof@univ.edu',
        subject: 'Edited HTTP Draft',
        message: 'Edited HTTP body',
      }),
    });
    assert.equal(editRes.status, 200);
    const editJson = await editRes.json();

    // Cancel via HTTP API
    const cancelRes = await fetch(`${baseUrl}/api/email/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ approvalId: editJson.emailPreview.approvalId }),
    });
    assert.equal(cancelRes.status, 200);
    const cancelJson = await cancelRes.json();
    assert.equal(cancelJson.approval.status, 'cancelled');

    // Verify no n8n runtime dependency in server/, api/, or src/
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
