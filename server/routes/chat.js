import { Router } from 'express';
import { getEnv } from '../config/env.js';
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

router.post('/', chatLimiter, async (req, res, next) => {
  try {
    const env = getEnv();
    const { message, conversationId } = req.body || {};

    const checked = validateChatInput(message);
    if (!checked.valid) {
      return res.status(400).json({ error: checked.error });
    }

    if (req.auth.ownerType === 'demo') {
      const used = await storage.countDemoMessagesToday(req.auth.ownerId);
      if (used >= env.demoDailyMessageLimit) {
        return res.status(429).json({
          error: `Public Demo Mode daily limit (${env.demoDailyMessageLimit} messages) reached. Connect your own Google account or try again tomorrow.`,
        });
      }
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
        ownerType: req.auth.ownerType,
        title: deriveConversationTitle(checked.text),
      });
    }

    // Preserve Simple Memory context window of 10 recent messages
    const historyMessages = await storage.getRecentContextMessages(
      conversation.id,
      req.auth.ownerId,
      10
    );

    const agentResult = await runNovaAgent({
      ownerId: req.auth.ownerId,
      ownerType: req.auth.ownerType,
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
