import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { storage } from '../services/storageService.js';

const router = Router();

router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const conversations = await storage.listConversations(req.auth.ownerId, 40);
    res.json({ conversations });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const conversation = await storage.getConversationById(req.params.id, req.auth.ownerId);
    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found.' });
    }
    const [messages, approvals] = await Promise.all([
      storage.getConversationMessages(conversation.id, req.auth.ownerId, 150),
      storage.getApprovalsForConversation(conversation.id, req.auth.ownerId),
    ]);
    return res.json({ conversation, messages, approvals });
  } catch (err) {
    return next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const deleted = await storage.deleteConversation(req.params.id, req.auth.ownerId);
    if (!deleted) {
      return res.status(404).json({ error: 'Conversation not found.' });
    }
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

export default router;
