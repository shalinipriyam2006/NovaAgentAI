import { Router } from 'express';
import { requireAiConsent, requireAuth } from '../middleware/auth.js';
import { createRateLimiter } from '../middleware/rateLimit.js';
import { runNovaAgent } from '../services/geminiAgent.js';
import { storage } from '../services/storageService.js';
import { validateChatInput } from '../services/validation.js';

const router = Router();
const chatLimiter = createRateLimiter({ name: 'chat', maxRequests: 25, windowMs: 60 * 1000 });

function deriveConversationTitle(text) {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  return cleaned.length > 52 ? `${cleaned.slice(0, 49)}...` : cleaned;
}

router.post('/', requireAuth, requireAiConsent, chatLimiter, async (req, res, next) => {
  try {
    const { message, conversationId } = req.body || {};

    const checked = validateChatInput(message);
    if (!checked.valid) {
      return res.status(400).json({ error: checked.error });
    }

    let conversation = null;
    if (conversationId) {
      conversation = await storage.getConversationById(conversationId, req.auth.ownerId);
      if (!conversation) {
        return res.status(404).json({ error: 'Conversation not found.' });
      }
    } else {
      conversation = await storage.createConversation({
        ownerId: req.auth.ownerId,
        ownerType: 'live',
        title: deriveConversationTitle(checked.text),
      });
    }

    const historyMessages = await storage.getRecentContextMessages(
      conversation.id,
      req.auth.ownerId,
      10
    );

    const agentResult = await runNovaAgent({
      ownerId: req.auth.ownerId,
      ownerType: 'live',
      userId: req.auth.userId,
      conversationId: conversation.id,
      historyMessages,
      userMessage: checked.text,
    });

    const userMsg = await storage.addMessage({
      conversationId: conversation.id,
      ownerId: req.auth.ownerId,
      role: 'user',
      content: checked.text,
    });

    const assistantMsg = await storage.addMessage({
      conversationId: conversation.id,
      ownerId: req.auth.ownerId,
      role: 'assistant',
      content: agentResult.reply,
      emailPreview: agentResult.emailPreview,
      toolTrace: agentResult.toolTrace,
    });

    const shouldUpdateTitle = conversation.title === 'New Conversation';
    await storage.touchConversation(
      conversation.id,
      req.auth.ownerId,
      shouldUpdateTitle ? deriveConversationTitle(checked.text) : undefined
    );

    const updatedConv = await storage.getConversationById(conversation.id, req.auth.ownerId);

    return res.json({
      conversation: updatedConv,
      userMessage: userMsg,
      assistantMessage: assistantMsg,
      modelUsed: agentResult.modelUsed,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
