import mongoose from 'mongoose';

const conversationSchema = new mongoose.Schema(
  {
    ownerId: { type: String, required: true, index: true },
    ownerType: { type: String, enum: ['live', 'demo'], required: true, index: true },
    title: { type: String, default: 'New Conversation', trim: true, maxlength: 140 },
    lastMessageAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

conversationSchema.index({ ownerId: 1, lastMessageAt: -1 });

export const ConversationModel =
  mongoose.models.Conversation || mongoose.model('Conversation', conversationSchema);
