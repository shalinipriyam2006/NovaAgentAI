import mongoose from 'mongoose';

const emailApprovalSchema = new mongoose.Schema(
  {
    ownerId: { type: String, required: true, index: true },
    conversationId: { type: String, default: null, index: true },
    draftId: { type: String, required: true, index: true },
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
    isReply: { type: Boolean, default: false },
    contentHash: { type: String, required: true },
    status: {
      type: String,
      enum: [
        'pending',
        'sending',
        'approved_sent',
        'rejected',
        'cancelled',
        'expired',
        'failed',
        'superseded',
      ],
      default: 'pending',
      index: true,
    },
    expiresAt: { type: Date, required: true, index: true },
    decidedAt: { type: Date, default: null },
    gmailMessageId: { type: String, default: null },
    gmailThreadId: { type: String, default: null },
    failureReason: { type: String, default: null },
  },
  { timestamps: true }
);

emailApprovalSchema.index({ ownerId: 1, status: 1, createdAt: -1 });

export const EmailApprovalModel =
  mongoose.models.EmailApproval || mongoose.model('EmailApproval', emailApprovalSchema);
