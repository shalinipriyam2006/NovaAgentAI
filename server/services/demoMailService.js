import { storage } from './storageService.js';

const NOW = Date.now();
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

const SAMPLE_DEMO_INBOX = [
  {
    id: 'demo-msg-101',
    threadId: 'demo-thread-101',
    from: 'Dr. Ananya Rao <ananya.rao@university.edu>',
    fromEmail: 'ananya.rao@university.edu',
    to: 'demo.visitor@novaagent.demo',
    cc: '',
    subject: 'Confirmation: Cloud & Agentic AI Technical Workshop',
    date: new Date(NOW - 2 * HOUR).toISOString(),
    internalDate: NOW - 2 * HOUR,
    messageIdHeader: '<demo-msg-101@university.edu>',
    references: '<demo-msg-101@university.edu>',
    snippet:
      'Please confirm your attendance for the Cloud & Agentic AI Workshop before Thursday 5:00 PM...',
    isUnread: true,
    isImportant: true,
    labels: ['INBOX', 'UNREAD', 'IMPORTANT'],
    textBody:
      'Hello,\n\nThank you for expressing interest in the Cloud & Agentic AI Technical Workshop hosted by the Computer Science Department.\n\nWorkshop Details:\n- Date: December 18, 2026\n- Time: 10:00 AM - 4:00 PM IST\n- Venue: Main Auditorium, Block B\n\nRequired Actions:\n1. Please reply to confirm your attendance by Thursday, December 14, 2026 at 5:00 PM.\n2. Bring your laptop with Node.js 20+ installed.\n\nBest regards,\nDr. Ananya Rao\nAssociate Professor, Department of Computer Science',
    htmlBody: null,
  },
  {
    id: 'demo-msg-102',
    threadId: 'demo-thread-102',
    from: 'Talent Acquisition <careers@cloudscale.example.com>',
    fromEmail: 'careers@cloudscale.example.com',
    to: 'demo.visitor@novaagent.demo',
    cc: '',
    subject: 'Software Engineering Internship — Technical Interview Schedule',
    date: new Date(NOW - 6 * HOUR).toISOString(),
    internalDate: NOW - 6 * HOUR,
    messageIdHeader: '<demo-msg-102@cloudscale.example.com>',
    references: '<demo-msg-102@cloudscale.example.com>',
    snippet:
      'We are pleased to invite you to the technical interview round for the Full-Stack Software Engineering Internship...',
    isUnread: true,
    isImportant: true,
    labels: ['INBOX', 'UNREAD', 'IMPORTANT'],
    textBody:
      'Hi,\n\nWe reviewed your portfolio and full-stack projects and would love to invite you to a 45-minute technical interview for our Software Engineering Internship.\n\nPlease share your availability for two time slots between December 15 and December 17, 2026 (10:00 AM - 5:00 PM IST).\n\nDeadline to respond: December 13, 2026.\n\nWarm regards,\nPriya Menon\nTalent Acquisition Team, CloudScale Labs',
    htmlBody: null,
  },
  {
    id: 'demo-msg-103',
    threadId: 'demo-thread-103',
    from: 'Arjun Karthik <arjun.k@devcohort.example.org>',
    fromEmail: 'arjun.k@devcohort.example.org',
    to: 'demo.visitor@novaagent.demo',
    cc: 'team@devcohort.example.org',
    subject: 'Sprint Review Notes & API Deployment Checklist',
    date: new Date(NOW - 1 * DAY).toISOString(),
    internalDate: NOW - 1 * DAY,
    messageIdHeader: '<demo-msg-103@devcohort.example.org>',
    references: '<demo-msg-103@devcohort.example.org>',
    snippet:
      'Here is a summary of our production readiness checklist before Friday deployment on Vercel...',
    isUnread: false,
    isImportant: false,
    labels: ['INBOX'],
    textBody:
      'Hey team,\n\nGreat progress on the release! Before we push to production on Friday, please complete:\n- Verify environment variables in Vercel project settings\n- Run the automated integration test suite\n- Share your API endpoint smoke-test confirmation by Thursday noon.\n\nThanks,\nArjun',
    htmlBody: null,
  },
  {
    id: 'demo-msg-104',
    threadId: 'demo-thread-104',
    from: 'Hackathon Committee <organizers@techsprint.example.org>',
    fromEmail: 'organizers@techsprint.example.org',
    to: 'demo.visitor@novaagent.demo',
    cc: '',
    subject: 'Finalist Submission Reminder: Demo Video & GitHub Repository',
    date: new Date(NOW - 2 * DAY).toISOString(),
    internalDate: NOW - 2 * DAY,
    messageIdHeader: '<demo-msg-104@techsprint.example.org>',
    references: '<demo-msg-104@techsprint.example.org>',
    snippet:
      'Congratulations on advancing to the TechSprint finals. Please submit your live demo link...',
    isUnread: true,
    isImportant: false,
    labels: ['INBOX', 'UNREAD'],
    textBody:
      'Congratulations!\n\nYour team has been shortlisted for the TechSprint 2026 AI Track Finals.\n\nPlease upload:\n1. Your public GitHub repository URL\n2. A 3-minute walkthrough video\n3. Live deployed HTTPS URL\n\nSubmission deadline: December 20, 2026 at 11:59 PM IST.\n\nBest,\nTechSprint Organizing Committee',
    htmlBody: null,
  },
  {
    id: 'demo-msg-105',
    threadId: 'demo-thread-105',
    from: 'Academic Office <registrar@university.edu>',
    fromEmail: 'registrar@university.edu',
    to: 'demo.visitor@novaagent.demo',
    cc: '',
    subject: 'Semester Project Mid-Term Evaluation Schedule',
    date: new Date(NOW - 4 * DAY).toISOString(),
    internalDate: NOW - 4 * DAY,
    messageIdHeader: '<demo-msg-105@university.edu>',
    references: '<demo-msg-105@university.edu>',
    snippet:
      'Mid-term project presentations are scheduled for next Tuesday in Seminar Hall 2...',
    isUnread: false,
    isImportant: false,
    labels: ['INBOX'],
    textBody:
      'Dear Student,\n\nYour final-year capstone project mid-term evaluation is scheduled for Tuesday, December 16, 2026 at 2:00 PM in Seminar Hall 2.\n\nPlease bring a 5-slide architecture overview.\n\nRegards,\nAcademic Office',
    htmlBody: null,
  },
];

function matchesQuery(msg, rawQuery = '') {
  const q = String(rawQuery || '').trim().toLowerCase();
  if (!q || q === 'in:inbox') return true;

  const tokens = q.match(/(?:[^\s"]+|"[^"]*")+/g) || [];
  for (const rawToken of tokens) {
    const token = rawToken.replace(/^"|"$/g, '');
    if (token === 'in:inbox') continue;
    if (token === 'is:unread') {
      if (!msg.isUnread) return false;
      continue;
    }
    if (token === 'is:important') {
      if (!msg.isImportant) return false;
      continue;
    }
    if (token === 'newer_than:1d') {
      if (Date.now() - msg.internalDate > DAY) return false;
      continue;
    }
    if (token.startsWith('from:')) {
      const needle = token.slice(5);
      if (!msg.from.toLowerCase().includes(needle)) return false;
      continue;
    }
    if (token.startsWith('subject:')) {
      const needle = token.slice(8);
      if (!msg.subject.toLowerCase().includes(needle)) return false;
      continue;
    }
    const haystack = `${msg.from} ${msg.subject} ${msg.snippet} ${msg.textBody}`.toLowerCase();
    if (!haystack.includes(token)) return false;
  }
  return true;
}

export function listDemoMessages({ query = 'in:inbox', maxResults = 15, pageToken = null }) {
  const filtered = SAMPLE_DEMO_INBOX.filter((m) => matchesQuery(m, query));
  const start = pageToken ? Number(pageToken) || 0 : 0;
  const limit = Math.min(Math.max(Number(maxResults) || 15, 1), 30);
  const slice = filtered.slice(start, start + limit).map(({ textBody, htmlBody, ...meta }) => meta);
  const nextPageToken = start + limit < filtered.length ? String(start + limit) : null;

  return {
    messages: slice,
    nextPageToken,
    resultSizeEstimate: filtered.length,
    mode: 'demo',
  };
}

export function getDemoMessage(messageId) {
  return SAMPLE_DEMO_INBOX.find((m) => m.id === messageId) || null;
}

export async function listDemoDrafts(ownerId) {
  const drafts = await storage.listDraftsForOwner(ownerId, 30);
  return {
    drafts: drafts.map((d) => ({
      gmailDraftId: null,
      id: d.id,
      threadId: d.threadId || null,
      from: 'demo.visitor@novaagent.demo',
      to: d.to,
      cc: (d.cc || []).join(', '),
      subject: d.subject,
      date: d.createdAt,
      snippet: d.message.slice(0, 140),
      textBody: d.message,
      status: d.status,
      mode: 'demo',
    })),
    nextPageToken: null,
    mode: 'demo',
  };
}

export async function listDemoSent(ownerId) {
  const sent = await storage.listSentApprovalsForOwner(ownerId, 30);
  return {
    messages: sent.map((s) => ({
      id: s.gmailMessageId || s.id,
      threadId: s.threadId || null,
      from: 'demo.visitor@novaagent.demo',
      to: s.to,
      cc: (s.cc || []).join(', '),
      subject: s.subject,
      date: s.decidedAt || s.createdAt,
      snippet: s.message.slice(0, 140),
      textBody: s.message,
      isUnread: false,
      isImportant: false,
      labels: ['SENT', 'DEMO_SIMULATED'],
      mode: 'demo',
    })),
    nextPageToken: null,
    mode: 'demo',
  };
}

export async function getDemoStats(ownerId) {
  const [drafts, sent, pending] = await Promise.all([
    storage.listDraftsForOwner(ownerId, 50),
    storage.listSentApprovalsForOwner(ownerId, 50),
    storage.listPendingApprovalsForOwner(ownerId, 50),
  ]);

  return {
    inboxTotal: SAMPLE_DEMO_INBOX.length,
    unreadCount: SAMPLE_DEMO_INBOX.filter((m) => m.isUnread).length,
    sentTotal: sent.length,
    draftsCount: drafts.length,
    pendingApprovals: pending.length,
    source: 'demo-sample',
  };
}
