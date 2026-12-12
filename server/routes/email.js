import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { createRateLimiter } from '../middleware/rateLimit.js';
import {
  approveAndSendEmailWorkflow,
  createDraftWorkflow,
  editPendingApprovalWorkflow,
  rejectEmailWorkflow,
  requestEmailApprovalWorkflow,
} from '../services/emailWorkflow.js';
import { storage } from '../services/storageService.js';

const router = Router();
const emailLimiter = createRateLimiter({ name: 'email', maxRequests: 25, windowMs: 60 * 1000 });

router.use(requireAuth);

router.post('/draft', emailLimiter, async (req, res, next) => {
  try {
    const {
      conversationId = null,
      to,
      cc = [],
      bcc = [],
      subject,
      message,
      threadId = null,
      inReplyTo = null,
      references = null,
      replyToMessageId = null,
      tone = 'formal',
      isReply = false,
      saveOnly = false,
    } = req.body || {};

    let targetConversationId = conversationId;
    if (targetConversationId) {
      const conv = await storage.getConversationById(targetConversationId, req.auth.ownerId);
      if (!conv) {
        return res.status(404).json({ error: 'Conversation not found.' });
      }
    }

    const draft = await createDraftWorkflow({
      ownerId: req.auth.ownerId,
      ownerType: 'live',
      userId: req.auth.userId,
      conversationId: targetConversationId,
      to,
      cc,
      bcc,
      subject,
      message,
      threadId,
      inReplyTo,
      references,
      replyToMessageId,
      tone,
      isReply,
    });

    if (saveOnly) {
      return res.json({
        conversationId: targetConversationId,
        draft,
        emailPreview: null,
      });
    }

    const emailPreview = await requestEmailApprovalWorkflow({
      ownerId: req.auth.ownerId,
      ownerType: 'live',
      userId: req.auth.userId,
      conversationId: targetConversationId,
      draftId: draft.id,
      to: draft.to,
      cc: draft.cc,
      bcc: draft.bcc,
      subject: draft.subject,
      message: draft.message,
      threadId: draft.threadId,
      inReplyTo: draft.inReplyTo,
      references: draft.references,
      replyToMessageId: draft.replyToMessageId,
      tone: draft.tone,
      isReply: draft.isReply,
    });

    return res.json({
      conversationId: targetConversationId,
      draft,
      emailPreview,
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/edit', emailLimiter, async (req, res, next) => {
  try {
    const { approvalId, to, cc, bcc, subject, message } = req.body || {};
    const emailPreview = await editPendingApprovalWorkflow({
      ownerId: req.auth.ownerId,
      ownerType: 'live',
      userId: req.auth.userId,
      approvalId,
      to,
      cc,
      bcc,
      subject,
      message,
    });
    return res.json({ success: true, emailPreview });
  } catch (err) {
    return next(err);
  }
});

router.post('/approve', emailLimiter, async (req, res, next) => {
  try {
    const { approvalId } = req.body || {};
    const result = await approveAndSendEmailWorkflow({
      ownerId: req.auth.ownerId,
      ownerType: 'live',
      userId: req.auth.userId,
      approvalId,
    });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

router.post('/reject', emailLimiter, async (req, res, next) => {
  try {
    const { approvalId } = req.body || {};
    const result = await rejectEmailWorkflow({
      ownerId: req.auth.ownerId,
      approvalId,
      reason: 'rejected',
    });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

router.post('/cancel', emailLimiter, async (req, res, next) => {
  try {
    const { approvalId } = req.body || {};
    const result = await rejectEmailWorkflow({
      ownerId: req.auth.ownerId,
      approvalId,
      reason: 'cancelled',
    });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

export default router;
