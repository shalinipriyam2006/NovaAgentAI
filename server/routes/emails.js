import { Router } from 'express';
import { createRateLimiter } from '../middleware/rateLimit.js';
import {
  assistEmailWritingWithAI,
  convertNaturalLanguageToGmailQuery,
  generateSmartReplyWithAI,
  summarizeEmailWithAI,
} from '../services/aiAssistantTools.js';
import {
  getDemoMessage,
  getDemoStats,
  listDemoDrafts,
  listDemoMessages,
  listDemoSent,
} from '../services/demoMailService.js';
import {
  getGmailMessage,
  getGmailStats,
  listGmailDrafts,
  listGmailMessages,
} from '../services/gmailService.js';
import { storage } from '../services/storageService.js';

const router = Router();
const mailLimiter = createRateLimiter({ name: 'emails', maxRequests: 40, windowMs: 60 * 1000 });

router.get('/', mailLimiter, async (req, res, next) => {
  try {
    const folder = String(req.query.folder || 'inbox').toLowerCase();
    const rawQuery = String(req.query.q || '').trim();
    const isNaturalLanguage = req.query.nl === '1' || req.query.nl === 'true';
    const limit = Math.min(Math.max(Number(req.query.limit) || 15, 1), 30);
    const pageToken = req.query.pageToken ? String(req.query.pageToken) : null;

    if (folder === 'drafts') {
      if (req.auth.ownerType === 'live') {
        const result = await listGmailDrafts({
          userId: req.auth.userId,
          maxResults: limit,
          pageToken,
        });
        return res.json({ ...result, folder, mode: 'live' });
      }
      const result = await listDemoDrafts(req.auth.ownerId);
      return res.json({ ...result, folder });
    }

    if (folder === 'sent') {
      if (req.auth.ownerType === 'live') {
        const result = await listGmailMessages({
          userId: req.auth.userId,
          query: rawQuery ? `in:sent ${rawQuery}` : 'in:sent',
          maxResults: limit,
          pageToken,
        });
        return res.json({ ...result, folder, mode: 'live' });
      }
      const result = await listDemoSent(req.auth.ownerId);
      return res.json({ ...result, folder });
    }

    let gmailQuery = rawQuery;
    let querySource = 'direct';

    if (rawQuery && isNaturalLanguage) {
      const converted = await convertNaturalLanguageToGmailQuery(rawQuery);
      gmailQuery = converted.gmailQuery;
      querySource = converted.source;
    } else if (!gmailQuery) {
      gmailQuery = folder === 'unread' ? 'is:unread' : 'in:inbox';
    } else if (folder === 'unread' && !gmailQuery.includes('is:unread')) {
      gmailQuery = `is:unread ${gmailQuery}`;
    }

    if (req.auth.ownerType === 'live') {
      const result = await listGmailMessages({
        userId: req.auth.userId,
        query: gmailQuery,
        maxResults: limit,
        pageToken,
      });
      return res.json({
        ...result,
        folder,
        appliedQuery: gmailQuery,
        querySource,
        mode: 'live',
      });
    }

    const result = listDemoMessages({
      query: gmailQuery,
      maxResults: limit,
      pageToken,
    });
    return res.json({
      ...result,
      folder,
      appliedQuery: gmailQuery,
      querySource,
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/stats', mailLimiter, async (req, res, next) => {
  try {
    const [pendingApprovals, recentLogs] = await Promise.all([
      storage.listPendingApprovalsForOwner(req.auth.ownerId, 10),
      storage.listExecutionLogs(req.auth.ownerId, 10),
    ]);

    if (req.auth.ownerType === 'live') {
      const gmailStats = await getGmailStats({ userId: req.auth.userId });
      return res.json({
        mode: 'live',
        stats: {
          ...gmailStats,
          pendingApprovals: pendingApprovals.length,
        },
        pendingApprovals,
        recentActivity: recentLogs,
      });
    }

    const demoStats = await getDemoStats(req.auth.ownerId);
    return res.json({
      mode: 'demo',
      stats: demoStats,
      pendingApprovals,
      recentActivity: recentLogs,
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/activity', mailLimiter, async (req, res, next) => {
  try {
    const [logs, pendingApprovals] = await Promise.all([
      storage.listExecutionLogs(req.auth.ownerId, 50),
      storage.listPendingApprovalsForOwner(req.auth.ownerId, 20),
    ]);
    return res.json({ mode: req.auth.ownerType, logs, pendingApprovals });
  } catch (err) {
    return next(err);
  }
});

router.post('/ai-assist', mailLimiter, async (req, res, next) => {
  try {
    const { action = 'draft', tone = 'formal', subject = '', text = '', prompt = '' } = req.body || {};
    const result = await assistEmailWritingWithAI({
      action,
      tone,
      subject,
      text,
      promptText: prompt,
    });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

router.get('/:id', mailLimiter, async (req, res, next) => {
  try {
    const messageId = req.params.id;
    if (req.auth.ownerType === 'live') {
      const email = await getGmailMessage({ userId: req.auth.userId, messageId });
      return res.json({ mode: 'live', email });
    }
    const email = getDemoMessage(messageId);
    if (!email) {
      return res.status(404).json({ error: 'Sample demo email not found.' });
    }
    return res.json({ mode: 'demo', email });
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/summarize', mailLimiter, async (req, res, next) => {
  try {
    const messageId = req.params.id;
    const email =
      req.auth.ownerType === 'live'
        ? await getGmailMessage({ userId: req.auth.userId, messageId })
        : getDemoMessage(messageId);

    if (!email) {
      return res.status(404).json({ error: 'Email not found.' });
    }

    const summary = await summarizeEmailWithAI({ email });
    return res.json({ mode: req.auth.ownerType, summary });
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/smart-reply', mailLimiter, async (req, res, next) => {
  try {
    const messageId = req.params.id;
    const { style = 'formal', instructions = '' } = req.body || {};

    const email =
      req.auth.ownerType === 'live'
        ? await getGmailMessage({ userId: req.auth.userId, messageId })
        : getDemoMessage(messageId);

    if (!email) {
      return res.status(404).json({ error: 'Email not found.' });
    }

    const reply = await generateSmartReplyWithAI({ email, style, instructions });
    return res.json({ mode: req.auth.ownerType, reply });
  } catch (err) {
    return next(err);
  }
});

export default router;
