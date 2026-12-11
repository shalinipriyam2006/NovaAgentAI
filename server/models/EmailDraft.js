import mongoose from 'mongoose';

const emailDraftSchema = new mongoose.Schema(
  {
    ownerId: { type: String, required: true, index: true },
    conversationId: { type: String, default: null, index: true },
    mode: { type: String, enum: ['live', 'demo'], required: true },
    to: { type: String, required: true, trim: true, lowercase: true },
    cc: { type: [String], default: [] },
    bcc: { type: [String], default: [] },
    subject: { type: String, required: true, trim: true },
    message: { type: String, required: true },
    threadId: { type: String, default: null },
    inReplyTo: { type: String, default: null },
    references: { type: String, default: null },
    replyToMessageId: { type: String, default: null },
    tone: { type: String, default: 'formal' },
    isReply: { type: Boolean, default: false },
    contentHash: { type: String, required: true, index: true },
    gmailDraftId: { type: String, default: null },
    status: {
      type: String,
      enum: [
        'drafted',
        'pending_approval',
        'approved',
        'sending',
        'sent',
        'rejected',
        'cancelled',
        'failed',
        'superseded',
      ],
      default: 'drafted',
      index: true,
    },
  },
  { timestamps: true }
);

emailDraftSchema.index({ ownerId: 1, conversationId: 1, createdAt: -1 });

export const EmailDraftModel =
  mongoose.models.EmailDraft || mongoose.model('EmailDraft', emailDraftSchema);
