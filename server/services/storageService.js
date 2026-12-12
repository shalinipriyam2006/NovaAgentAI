import crypto from 'node:crypto';
import { connectDB } from '../config/db.js';
import { getEnv } from '../config/env.js';
import { UserModel } from '../models/User.js';
import { ConversationModel } from '../models/Conversation.js';
import { MessageModel } from '../models/Message.js';
import { EmailDraftModel } from '../models/EmailDraft.js';
import { EmailApprovalModel } from '../models/EmailApproval.js';
import { EmailExecutionLogModel } from '../models/EmailExecutionLog.js';

// Process-scoped fallback store used ONLY when MONGODB_URI is not configured (e.g. local demo/unit tests).
const mem = {
  users: new Map(),
  conversations: new Map(),
  messages: [],
  drafts: new Map(),
  approvals: new Map(),
  logs: [],
  rateLimits: new Map(),
};

function newId() {
  return crypto.randomBytes(12).toString('hex');
}

async function useMongo() {
  const isTestRunner =
    process.env.NODE_ENV === 'test' ||
    process.execArgv.includes('--test') ||
    process.argv.some((a) => a.endsWith('.test.js'));
  if (isTestRunner && !process.env.REAL_MONGO_TEST) {
    return false;
  }
  const { mongodbUri } = getEnv();
  if (!mongodbUri) {
    throw new Error(
      'MONGODB_URI is not configured. Persistent MongoDB Atlas storage is required.'
    );
  }
  await connectDB();
  return true;
}

function toPlain(doc) {
  if (!doc) return null;
  if (typeof doc.toObject === 'function') {
    const obj = doc.toObject();
    obj.id = String(obj._id);
    return obj;
  }
  return { ...doc, id: String(doc._id || doc.id) };
}

export const storage = {
  async upsertGoogleUser({
    googleId,
    email,
    name,
    picture,
    encryptedAccessToken,
    encryptedRefreshToken,
    tokenExpiry,
    oauthScope,
  }) {
    if (await useMongo()) {
      const update = {
        email: email.toLowerCase(),
        name,
        picture,
        encryptedAccessToken,
        tokenExpiry,
        oauthScope,
        tokenStatus: 'active',
        lastLoginAt: new Date(),
      };
      if (encryptedRefreshToken) {
        update.encryptedRefreshToken = encryptedRefreshToken;
      }
      const doc = await UserModel.findOneAndUpdate(
        { googleId },
        { $set: update, $setOnInsert: { googleId } },
        { new: true, upsert: true }
      );
      return toPlain(doc);
    }

    let existing = [...mem.users.values()].find((u) => u.googleId === googleId);
    const now = new Date();
    if (existing) {
      existing = {
        ...existing,
        email: email.toLowerCase(),
        name,
        picture,
        encryptedAccessToken,
        encryptedRefreshToken: encryptedRefreshToken || existing.encryptedRefreshToken,
        tokenExpiry,
        oauthScope,
        tokenStatus: 'active',
        lastLoginAt: now,
        updatedAt: now,
      };
      mem.users.set(existing._id, existing);
      return toPlain(existing);
    }

    const id = newId();
    const user = {
      _id: id,
      googleId,
      email: email.toLowerCase(),
      name,
      picture,
      encryptedAccessToken,
      encryptedRefreshToken: encryptedRefreshToken || '',
      tokenExpiry,
      oauthScope,
      tokenStatus: 'active',
      preferences: { theme: 'system', defaultTone: 'formal', language: 'auto' },
      lastLoginAt: now,
      createdAt: now,
      updatedAt: now,
    };
    mem.users.set(id, user);
    return toPlain(user);
  },

  async getUserById(userId) {
    if (!userId) return null;
    if (await useMongo()) {
      const doc = await UserModel.findById(userId);
      return toPlain(doc);
    }
    return toPlain(mem.users.get(String(userId)) || null);
  },

  async updateUserTokens(
    userId,
    { encryptedAccessToken, tokenExpiry, encryptedRefreshToken, tokenStatus = 'active' }
  ) {
    if (await useMongo()) {
      const update = { encryptedAccessToken, tokenExpiry, tokenStatus };
      if (encryptedRefreshToken) {
        update.encryptedRefreshToken = encryptedRefreshToken;
      }
      const doc = await UserModel.findByIdAndUpdate(userId, { $set: update }, { new: true });
      return toPlain(doc);
    }
    const existing = mem.users.get(String(userId));
    if (!existing) return null;
    existing.encryptedAccessToken = encryptedAccessToken;
    existing.tokenExpiry = tokenExpiry;
    existing.tokenStatus = tokenStatus;
    if (encryptedRefreshToken) existing.encryptedRefreshToken = encryptedRefreshToken;
    existing.updatedAt = new Date();
    return toPlain(existing);
  },

  async updateUserTokenStatus(userId, tokenStatus) {
    if (await useMongo()) {
      await UserModel.updateOne({ _id: userId }, { $set: { tokenStatus } });
      return;
    }
    const existing = mem.users.get(String(userId));
    if (existing) {
      existing.tokenStatus = tokenStatus;
      existing.updatedAt = new Date();
    }
  },

  async updateUserPreferences(userId, preferences) {
    const clean = {};
    if (['dark', 'light', 'system'].includes(preferences?.theme)) {
      clean['preferences.theme'] = preferences.theme;
    }
    if (['formal', 'friendly', 'concise', 'detailed'].includes(preferences?.defaultTone)) {
      clean['preferences.defaultTone'] = preferences.defaultTone;
    }
    if (['en', 'ta', 'auto'].includes(preferences?.language)) {
      clean['preferences.language'] = preferences.language;
    }

    if (await useMongo()) {
      const doc = await UserModel.findByIdAndUpdate(userId, { $set: clean }, { new: true });
      return toPlain(doc);
    }
    const existing = mem.users.get(String(userId));
    if (!existing) return null;
    existing.preferences = {
      ...(existing.preferences || {}),
      ...(preferences?.theme ? { theme: preferences.theme } : {}),
      ...(preferences?.defaultTone ? { defaultTone: preferences.defaultTone } : {}),
      ...(preferences?.language ? { language: preferences.language } : {}),
    };
    existing.updatedAt = new Date();
    return toPlain(existing);
  },

  async updateUserAiConsent(userId, consent) {
    const now = new Date();
    if (await useMongo()) {
      const doc = await UserModel.findByIdAndUpdate(
        userId,
        {
          $set: {
            aiProcessingConsent: Boolean(consent),
            aiConsentUpdatedAt: now,
          },
        },
        { new: true }
      );
      return toPlain(doc);
    }
    const existing = mem.users.get(String(userId));
    if (!existing) return null;
    existing.aiProcessingConsent = Boolean(consent);
    existing.aiConsentUpdatedAt = now;
    existing.updatedAt = now;
    return toPlain(existing);
  },

  async deleteAllUserData(userId, ownerId) {
    if (await useMongo()) {
      await Promise.all([
        ConversationModel.deleteMany({ ownerId }),
        MessageModel.deleteMany({ ownerId }),
        EmailDraftModel.deleteMany({ ownerId }),
        EmailApprovalModel.deleteMany({ ownerId }),
        EmailExecutionLogModel.deleteMany({ ownerId }),
        UserModel.deleteOne({ _id: userId }),
      ]);
      return true;
    }
    mem.users.delete(String(userId));
    for (const [k, v] of mem.conversations.entries()) {
      if (v.ownerId === ownerId) mem.conversations.delete(k);
    }
    mem.messages = mem.messages.filter((m) => m.ownerId !== ownerId);
    for (const [k, v] of mem.drafts.entries()) {
      if (v.ownerId === ownerId) mem.drafts.delete(k);
    }
    for (const [k, v] of mem.approvals.entries()) {
      if (v.ownerId === ownerId) mem.approvals.delete(k);
    }
    mem.logs = mem.logs.filter((l) => l.ownerId !== ownerId);
    return true;
  },

  async createConversation({ ownerId, ownerType = 'live', title }) {
    const cleanTitle = (title || 'New Conversation').trim().slice(0, 140);
    if (await useMongo()) {
      const doc = await ConversationModel.create({
        ownerId,
        ownerType,
        title: cleanTitle,
        lastMessageAt: new Date(),
      });
      return toPlain(doc);
    }
    const now = new Date();
    const conv = {
      _id: newId(),
      ownerId,
      ownerType,
      title: cleanTitle,
      lastMessageAt: now,
      createdAt: now,
      updatedAt: now,
    };
    mem.conversations.set(conv._id, conv);
    return toPlain(conv);
  },

  async listConversations(ownerId, limit = 30) {
    if (await useMongo()) {
      const docs = await ConversationModel.find({ ownerId })
        .sort({ lastMessageAt: -1 })
        .limit(limit)
        .lean();
      return docs.map((d) => ({ ...d, id: String(d._id) }));
    }
    return [...mem.conversations.values()]
      .filter((c) => c.ownerId === ownerId)
      .sort((a, b) => new Date(b.lastMessageAt) - new Date(a.lastMessageAt))
      .slice(0, limit)
      .map(toPlain);
  },

  async getConversationById(conversationId, ownerId) {
    if (!conversationId || !ownerId) return null;
    if (await useMongo()) {
      const doc = await ConversationModel.findOne({ _id: conversationId, ownerId }).lean();
      return doc ? { ...doc, id: String(doc._id) } : null;
    }
    const conv = mem.conversations.get(String(conversationId));
    if (!conv || conv.ownerId !== ownerId) return null;
    return toPlain(conv);
  },

  async touchConversation(conversationId, ownerId, maybeTitle) {
    const now = new Date();
    if (await useMongo()) {
      const update = { lastMessageAt: now };
      if (maybeTitle) update.title = maybeTitle.slice(0, 140);
      await ConversationModel.updateOne({ _id: conversationId, ownerId }, { $set: update });
      return;
    }
    const conv = mem.conversations.get(String(conversationId));
    if (conv && conv.ownerId === ownerId) {
      conv.lastMessageAt = now;
      conv.updatedAt = now;
      if (maybeTitle) conv.title = maybeTitle.slice(0, 140);
    }
  },

  async deleteConversation(conversationId, ownerId) {
    if (await useMongo()) {
      const conv = await ConversationModel.findOneAndDelete({ _id: conversationId, ownerId });
      if (!conv) return false;
      await Promise.all([
        MessageModel.deleteMany({ conversationId, ownerId }),
        EmailDraftModel.deleteMany({ conversationId, ownerId }),
        EmailApprovalModel.deleteMany({ conversationId, ownerId }),
      ]);
      return true;
    }
    const conv = mem.conversations.get(String(conversationId));
    if (!conv || conv.ownerId !== ownerId) return false;
    mem.conversations.delete(String(conversationId));
    mem.messages = mem.messages.filter(
      (m) => !(m.conversationId === String(conversationId) && m.ownerId === ownerId)
    );
    return true;
  },

  async addMessage({ conversationId, ownerId, role, content, emailPreview = null, toolTrace = [] }) {
    if (await useMongo()) {
      const doc = await MessageModel.create({
        conversationId,
        ownerId,
        role,
        content,
        emailPreview,
        toolTrace,
      });
      return toPlain(doc);
    }
    const now = new Date();
    const msg = {
      _id: newId(),
      conversationId: String(conversationId),
      ownerId,
      role,
      content,
      emailPreview,
      toolTrace,
      createdAt: now,
      updatedAt: now,
    };
    mem.messages.push(msg);
    return toPlain(msg);
  },

  async getConversationMessages(conversationId, ownerId, limit = 100) {
    if (await useMongo()) {
      const docs = await MessageModel.find({ conversationId, ownerId })
        .sort({ createdAt: 1 })
        .limit(limit)
        .lean();
      return docs.map((d) => ({ ...d, id: String(d._id) }));
    }
    return mem.messages
      .filter((m) => m.conversationId === String(conversationId) && m.ownerId === ownerId)
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
      .slice(-limit)
      .map(toPlain);
  },

  async getRecentContextMessages(conversationId, ownerId, windowLength = 10) {
    if (await useMongo()) {
      const docs = await MessageModel.find({ conversationId, ownerId })
        .sort({ createdAt: -1 })
        .limit(windowLength)
        .lean();
      return docs.reverse().map((d) => ({
        role: d.role,
        content: d.content,
        emailPreview: d.emailPreview || null,
      }));
    }
    return mem.messages
      .filter((m) => m.conversationId === String(conversationId) && m.ownerId === ownerId)
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
      .slice(-windowLength)
      .map((d) => ({
        role: d.role,
        content: d.content,
        emailPreview: d.emailPreview || null,
      }));
  },

  async updateMessagePreviewStatus({ ownerId, approvalId, status }) {
    if (await useMongo()) {
      await MessageModel.updateMany(
        { ownerId, 'emailPreview.approvalId': String(approvalId) },
        { $set: { 'emailPreview.status': status } }
      );
      return;
    }
    for (const msg of mem.messages) {
      if (msg.ownerId === ownerId && msg.emailPreview?.approvalId === String(approvalId)) {
        msg.emailPreview = { ...msg.emailPreview, status };
      }
    }
  },

  async createEmailDraft({
    ownerId,
    conversationId = null,
    mode,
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
    contentHash,
    gmailDraftId,
    status,
  }) {
    if (await useMongo()) {
      const doc = await EmailDraftModel.create({
        ownerId,
        conversationId,
        mode,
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
        contentHash,
        gmailDraftId: gmailDraftId || null,
        status: status || 'drafted',
      });
      return toPlain(doc);
    }
    const now = new Date();
    const draft = {
      _id: newId(),
      ownerId,
      conversationId: conversationId ? String(conversationId) : null,
      mode,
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
      contentHash,
      gmailDraftId: gmailDraftId || null,
      status: status || 'drafted',
      createdAt: now,
      updatedAt: now,
    };
    mem.drafts.set(draft._id, draft);
    return toPlain(draft);
  },

  async getDraftById(draftId, ownerId) {
    if (!draftId || !ownerId) return null;
    if (await useMongo()) {
      const doc = await EmailDraftModel.findOne({ _id: draftId, ownerId }).lean();
      return doc ? { ...doc, id: String(doc._id) } : null;
    }
    const draft = mem.drafts.get(String(draftId));
    if (!draft || draft.ownerId !== ownerId) return null;
    return toPlain(draft);
  },

  async getLatestDraftForConversation(conversationId, ownerId) {
    if (!conversationId) return null;
    if (await useMongo()) {
      const doc = await EmailDraftModel.findOne({ conversationId, ownerId })
        .sort({ createdAt: -1 })
        .lean();
      return doc ? { ...doc, id: String(doc._id) } : null;
    }
    const list = [...mem.drafts.values()]
      .filter((d) => d.conversationId === String(conversationId) && d.ownerId === ownerId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return toPlain(list[0] || null);
  },

  async supersedePendingApprovals({ ownerId, conversationId }) {
    if (!conversationId) return;
    if (await useMongo()) {
      await EmailApprovalModel.updateMany(
        { ownerId, conversationId, status: 'pending' },
        { $set: { status: 'superseded', decidedAt: new Date() } }
      );
      await EmailDraftModel.updateMany(
        { ownerId, conversationId, status: { $in: ['drafted', 'pending_approval'] } },
        { $set: { status: 'superseded' } }
      );
      return;
    }
    const now = new Date();
    for (const approval of mem.approvals.values()) {
      if (
        approval.ownerId === ownerId &&
        approval.conversationId === String(conversationId) &&
        approval.status === 'pending'
      ) {
        approval.status = 'superseded';
        approval.decidedAt = now;
      }
    }
    for (const draft of mem.drafts.values()) {
      if (
        draft.ownerId === ownerId &&
        draft.conversationId === String(conversationId) &&
        ['drafted', 'pending_approval'].includes(draft.status)
      ) {
        draft.status = 'superseded';
      }
    }
  },

  async createEmailApproval({
    ownerId,
    conversationId = null,
    draftId,
    mode,
    to,
    cc = [],
    bcc = [],
    subject,
    message,
    threadId = null,
    inReplyTo = null,
    references = null,
    replyToMessageId = null,
    isReply = false,
    contentHash,
    expiresAt,
  }) {
    if (await useMongo()) {
      await EmailDraftModel.updateOne(
        { _id: draftId, ownerId },
        { $set: { status: 'pending_approval' } }
      );
      const doc = await EmailApprovalModel.create({
        ownerId,
        conversationId,
        draftId,
        mode,
        to,
        cc,
        bcc,
        subject,
        message,
        threadId,
        inReplyTo,
        references,
        replyToMessageId,
        isReply,
        contentHash,
        status: 'pending',
        expiresAt,
      });
      return toPlain(doc);
    }
    const draft = mem.drafts.get(String(draftId));
    if (draft && draft.ownerId === ownerId) {
      draft.status = 'pending_approval';
    }
    const now = new Date();
    const approval = {
      _id: newId(),
      ownerId,
      conversationId: conversationId ? String(conversationId) : null,
      draftId: String(draftId),
      mode,
      to,
      cc,
      bcc,
      subject,
      message,
      threadId,
      inReplyTo,
      references,
      replyToMessageId,
      isReply,
      contentHash,
      status: 'pending',
      expiresAt,
      decidedAt: null,
      gmailMessageId: null,
      failureReason: null,
      createdAt: now,
      updatedAt: now,
    };
    mem.approvals.set(approval._id, approval);
    return toPlain(approval);
  },

  async getApprovalById(approvalId, ownerId) {
    if (!approvalId || !ownerId) return null;
    if (await useMongo()) {
      const doc = await EmailApprovalModel.findOne({ _id: approvalId, ownerId }).lean();
      return doc ? { ...doc, id: String(doc._id) } : null;
    }
    const approval = mem.approvals.get(String(approvalId));
    if (!approval || approval.ownerId !== ownerId) return null;
    return toPlain(approval);
  },

  // Atomically locks a pending approval to 'sending' ONLY if owned, pending, matching contentHash, and unexpired.
  async claimPendingApproval({ approvalId, ownerId, expectedHash }) {
    const now = new Date();
    if (await useMongo()) {
      const filter = {
        _id: approvalId,
        ownerId,
        status: 'pending',
        expiresAt: { $gt: now },
      };
      if (expectedHash) {
        filter.contentHash = expectedHash;
      }
      const doc = await EmailApprovalModel.findOneAndUpdate(
        filter,
        { $set: { status: 'sending' } },
        { new: true }
      );
      return toPlain(doc);
    }

    const approval = mem.approvals.get(String(approvalId));
    if (!approval) return null;
    if (approval.ownerId !== ownerId) return null;
    if (approval.status !== 'pending') return null;
    if (new Date(approval.expiresAt) <= now) return null;
    if (expectedHash && approval.contentHash !== expectedHash) return null;
    approval.status = 'sending';
    approval.updatedAt = now;
    return toPlain(approval);
  },

  async finalizeApproval({ approvalId, draftId, ownerId, status, draftStatus, gmailMessageId = null, failureReason = null }) {
    const now = new Date();
    if (await useMongo()) {
      const doc = await EmailApprovalModel.findOneAndUpdate(
        { _id: approvalId, ownerId },
        {
          $set: {
            status,
            decidedAt: now,
            gmailMessageId,
            failureReason,
          },
        },
        { new: true }
      );
      if (draftId && draftStatus) {
        await EmailDraftModel.updateOne({ _id: draftId, ownerId }, { $set: { status: draftStatus } });
      }
      return toPlain(doc);
    }

    const approval = mem.approvals.get(String(approvalId));
    if (approval && approval.ownerId === ownerId) {
      approval.status = status;
      approval.decidedAt = now;
      approval.gmailMessageId = gmailMessageId;
      approval.failureReason = failureReason;
      approval.updatedAt = now;
    }
    const draft = mem.drafts.get(String(draftId));
    if (draft && draft.ownerId === ownerId && draftStatus) {
      draft.status = draftStatus;
      draft.updatedAt = now;
    }
    return toPlain(approval);
  },

  async rejectPendingApproval({ approvalId, ownerId, finalStatus = 'rejected' }) {
    const now = new Date();
    if (await useMongo()) {
      const doc = await EmailApprovalModel.findOneAndUpdate(
        { _id: approvalId, ownerId, status: 'pending' },
        { $set: { status: finalStatus, decidedAt: now } },
        { new: true }
      );
      if (doc?.draftId) {
        await EmailDraftModel.updateOne(
          { _id: doc.draftId, ownerId },
          { $set: { status: finalStatus } }
        );
      }
      return toPlain(doc);
    }
    const approval = mem.approvals.get(String(approvalId));
    if (!approval || approval.ownerId !== ownerId || approval.status !== 'pending') {
      return null;
    }
    approval.status = finalStatus;
    approval.decidedAt = now;
    approval.updatedAt = now;
    const draft = mem.drafts.get(String(approval.draftId));
    if (draft && draft.ownerId === ownerId) {
      draft.status = finalStatus;
    }
    return toPlain(approval);
  },

  async supersedeApprovalById(approvalId, ownerId) {
    const now = new Date();
    if (await useMongo()) {
      const doc = await EmailApprovalModel.findOneAndUpdate(
        { _id: approvalId, ownerId, status: 'pending' },
        { $set: { status: 'superseded', decidedAt: now } },
        { new: true }
      );
      if (doc?.draftId) {
        await EmailDraftModel.updateOne(
          { _id: doc.draftId, ownerId },
          { $set: { status: 'superseded' } }
        );
      }
      return toPlain(doc);
    }
    const approval = mem.approvals.get(String(approvalId));
    if (!approval || approval.ownerId !== ownerId || approval.status !== 'pending') return null;
    approval.status = 'superseded';
    approval.decidedAt = now;
    const draft = mem.drafts.get(String(approval.draftId));
    if (draft && draft.ownerId === ownerId) draft.status = 'superseded';
    return toPlain(approval);
  },

  async listExecutionLogs(ownerId, limit = 50) {
    if (await useMongo()) {
      const docs = await EmailExecutionLogModel.find({ ownerId })
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean();
      return docs.map((d) => ({ ...d, id: String(d._id) }));
    }
    return [...mem.logs]
      .filter((l) => l.ownerId === ownerId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, limit)
      .map(toPlain);
  },

  async listDraftsForOwner(ownerId, limit = 30) {
    if (await useMongo()) {
      const docs = await EmailDraftModel.find({ ownerId, status: { $ne: 'superseded' } })
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean();
      return docs.map((d) => ({ ...d, id: String(d._id) }));
    }
    return [...mem.drafts.values()]
      .filter((d) => d.ownerId === ownerId && d.status !== 'superseded')
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, limit)
      .map(toPlain);
  },

  async listSentApprovalsForOwner(ownerId, limit = 30) {
    if (await useMongo()) {
      const docs = await EmailApprovalModel.find({ ownerId, status: 'approved_sent' })
        .sort({ decidedAt: -1 })
        .limit(limit)
        .lean();
      return docs.map((d) => ({ ...d, id: String(d._id) }));
    }
    return [...mem.approvals.values()]
      .filter((a) => a.ownerId === ownerId && a.status === 'approved_sent')
      .sort((a, b) => new Date(b.decidedAt || b.createdAt) - new Date(a.decidedAt || a.createdAt))
      .slice(0, limit)
      .map(toPlain);
  },

  async listPendingApprovalsForOwner(ownerId, limit = 20) {
    const now = new Date();
    if (await useMongo()) {
      const docs = await EmailApprovalModel.find({
        ownerId,
        status: 'pending',
        expiresAt: { $gt: now },
      })
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean();
      return docs.map((d) => ({ ...d, id: String(d._id) }));
    }
    return [...mem.approvals.values()]
      .filter(
        (a) =>
          a.ownerId === ownerId && a.status === 'pending' && new Date(a.expiresAt) > now
      )
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, limit)
      .map(toPlain);
  },

  async markApprovalExpired(approvalId, ownerId) {
    if (await useMongo()) {
      await EmailApprovalModel.updateOne(
        { _id: approvalId, ownerId, status: 'pending' },
        { $set: { status: 'expired', decidedAt: new Date() } }
      );
      return;
    }
    const approval = mem.approvals.get(String(approvalId));
    if (approval && approval.ownerId === ownerId && approval.status === 'pending') {
      approval.status = 'expired';
      approval.decidedAt = new Date();
    }
  },

  async addExecutionLog(entry) {
    if (await useMongo()) {
      const doc = await EmailExecutionLogModel.create(entry);
      return toPlain(doc);
    }
    const log = { _id: newId(), ...entry, createdAt: new Date() };
    mem.logs.push(log);
    return toPlain(log);
  },

  async getApprovalsForConversation(conversationId, ownerId) {
    if (await useMongo()) {
      const docs = await EmailApprovalModel.find({ conversationId, ownerId })
        .sort({ createdAt: -1 })
        .lean();
      return docs.map((d) => ({ ...d, id: String(d._id) }));
    }
    return [...mem.approvals.values()]
      .filter((a) => a.conversationId === String(conversationId) && a.ownerId === ownerId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map(toPlain);
  },

  async countDemoMessagesToday(ownerId) {
    const startOfDay = new Date();
    startOfDay.setUTCHours(0, 0, 0, 0);
    if (await useMongo()) {
      return MessageModel.countDocuments({
        ownerId,
        role: 'user',
        createdAt: { $gte: startOfDay },
      });
    }
    return mem.messages.filter(
      (m) => m.ownerId === ownerId && m.role === 'user' && new Date(m.createdAt) >= startOfDay
    ).length;
  },

  // In-memory rate-limit bucket (for serverless per-instance burst protection)
  checkRateLimitBucket(key, maxRequests, windowMs) {
    const now = Date.now();
    const entry = mem.rateLimits.get(key);
    if (!entry || entry.resetAt <= now) {
      mem.rateLimits.set(key, { count: 1, resetAt: now + windowMs });
      return { allowed: true, remaining: maxRequests - 1, resetAt: now + windowMs };
    }
    if (entry.count >= maxRequests) {
      return { allowed: false, remaining: 0, resetAt: entry.resetAt };
    }
    entry.count += 1;
    return { allowed: true, remaining: maxRequests - entry.count, resetAt: entry.resetAt };
  },
};
