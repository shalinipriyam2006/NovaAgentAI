import mongoose from 'mongoose';

const emailPreviewSubSchema = new mongoose.Schema(
  {
    draftId: { type: String, required: true },
    approvalId: { type: String, required: true },
    to: { type: String, required: true },
    cc: { type: [String], default: [] },
    bcc: { type: [String], default: [] },
    subject: { type: String, required: true },
    message: { type: String, required: true },
    threadId: { type: String, default: null },
    inReplyTo: { type: String, default: null },
    references: { type: String, default: null },
    isReply: { type: Boolean, default: false },
    status: { type: String, required: true },
    mode: { type: String, enum: ['live', 'demo'], required: true },
    gmailDraftId: { type: String, default: null },
    expiresAt: { type: Date, default: null },
  },
  { _id: false }
);

const messageSchema = new mongoose.Schema(
  {
    conversationId: { type: String, required: true, index: true },
    ownerId: { type: String, required: true, index: true },
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true },
    emailPreview: { type: emailPreviewSubSchema, default: null },
    toolTrace: {
      type: [
        {
          tool: String,
          status: String,
          summary: String,
        },
      ],
      default: [],
    },
  },
  { timestamps: true }
);

messageSchema.index({ conversationId: 1, createdAt: 1 });

export const MessageModel = mongoose.models.Message || mongoose.model('Message', messageSchema);
