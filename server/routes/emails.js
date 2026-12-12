import { Router } from 'express';
import { requireAiConsent, requireAuth } from '../middleware/auth.js';
import { createRateLimiter } from '../middleware/rateLimit.js';
import {
  assistEmailWritingWithAI,
  convertNaturalLanguageToGmailQuery,
  deterministicNlToGmailQuery,
  generateSmartReplyWithAI,
  summarizeEmailWithAI,
} from '../services/aiAssistantTools.js';
import {
  getGmailMessage,
  getGmailStats,
  listGmailDrafts,
  listGmailMessages,
} from '../services/gmailService.js';
import { storage } from '../services/storageService.js';

const router = Router();
const mailLimiter = createRateLimiter({ name: 'emails', maxRequests: 40, windowMs: 60 * 1000 });

router.use(requireAuth);

router.get('/', mailLimiter, async (req, res, next) => {
  try {
    const folder = String(req.query.folder || 'inbox').toLowerCase();
    const rawQuery = String(req.query.q || '').trim();
    const isNaturalLanguage = req.query.nl === '1' || req.query.nl === 'true';
    const limit = Math.min(Math.max(Number(req.query.limit) || 15, 1), 30);
    const pageToken = req.query.pageToken ? String(req.query.pageToken) : null;

    if (folder === 'drafts') {
      const result = await listGmailDrafts({
        userId: req.auth.userId,
        maxResults: limit,
        pageToken,
      });
      return res.json({ ...result, folder });
    }

    if (folder === 'sent') {
      const result = await listGmailMessages({
        userId: req.auth.userId,
        query: rawQuery ? `in:sent ${rawQuery}` : 'in:sent',
        maxResults: limit,
        pageToken,
      });
      return res.json({ ...result, folder });
    }

    let gmailQuery = rawQuery;
    let querySource = 'direct';

    if (rawQuery && isNaturalLanguage) {
      if (req.auth.aiProcessingConsent) {
        const converted = await convertNaturalLanguageToGmailQuery(rawQuery);
        gmailQuery = converted.gmailQuery;
        querySource = converted.source;
      } else {
        gmailQuery = deterministicNlToGmailQuery(rawQuery);
        querySource = 'deterministic';
      }
    } else if (!gmailQuery) {
      gmailQuery = folder === 'unread' ? 'is:unread' : 'in:inbox';
    } else if (folder === 'unread' && !gmailQuery.includes('is:unread')) {
      gmailQuery = `is:unread ${gmailQuery}`;
    }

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
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/stats', mailLimiter, async (req, res, next) => {
  try {
    const [pendingApprovals, recentLogs, gmailStats] = await Promise.all([
      storage.listPendingApprovalsForOwner(req.auth.ownerId, 10),
      storage.listExecutionLogs(req.auth.ownerId, 10),
      getGmailStats({ userId: req.auth.userId }),
    ]);

    return res.json({
      stats: {
        ...gmailStats,
        pendingApprovals: pendingApprovals.length,
      },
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
    return res.json({ logs, pendingApprovals });
  } catch (err) {
    return next(err);
  }
});

router.post('/ai-assist', requireAiConsent, mailLimiter, async (req, res, next) => {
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
    const email = await getGmailMessage({
      userId: req.auth.userId,
      messageId: req.params.id,
    });
    return res.json({ email });
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/summarize', requireAiConsent, mailLimiter, async (req, res, next) => {
  try {
    const email = await getGmailMessage({
      userId: req.auth.userId,
      messageId: req.params.id,
    });
    const summary = await summarizeEmailWithAI({ email });
    return res.json({ summary });
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/smart-reply', requireAiConsent, mailLimiter, async (req, res, next) => {
  try {
    const { style = 'formal', instructions = '' } = req.body || {};
    const email = await getGmailMessage({
      userId: req.auth.userId,
      messageId: req.params.id,
    });
    const reply = await generateSmartReplyWithAI({ email, style, instructions });
    return res.json({ reply });
  } catch (err) {
    return next(err);
  }
});

export default router;
