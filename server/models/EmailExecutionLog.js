import mongoose from 'mongoose';

const emailExecutionLogSchema = new mongoose.Schema(
  {
    ownerId: { type: String, required: true, index: true },
    conversationId: { type: String, default: null, index: true },
    draftId: { type: String, default: null },
    approvalId: { type: String, default: null },
    mode: { type: String, enum: ['live', 'demo'], required: true },
    action: {
      type: String,
      enum: [
        'draft_created',
        'approval_requested',
        'approved_and_sent',
        'rejected',
        'cancelled',
        'edited',
        'send_failed',
        'duplicate_blocked',
      ],
      required: true,
    },
    recipient: { type: String, required: true },
    subject: { type: String, required: true },
    gmailMessageId: { type: String, default: null },
    details: { type: String, default: '' },
  },
  { timestamps: true }
);

emailExecutionLogSchema.index({ ownerId: 1, createdAt: -1 });

export const EmailExecutionLogModel =
  mongoose.models.EmailExecutionLog ||
  mongoose.model('EmailExecutionLog', emailExecutionLogSchema);
