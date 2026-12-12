import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    googleId: { type: String, required: true, unique: true, index: true },
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    name: { type: String, default: '' },
    picture: { type: String, default: '' },
    encryptedAccessToken: { type: String, default: '' },
    encryptedRefreshToken: { type: String, default: '' },
    tokenExpiry: { type: Date, default: null },
    oauthScope: { type: String, default: '' },
    tokenStatus: {
      type: String,
      enum: ['active', 'expired', 'revoked', 'insufficient_scope'],
      default: 'active',
    },
    preferences: {
      theme: { type: String, enum: ['dark', 'light', 'system'], default: 'system' },
      defaultTone: {
        type: String,
        enum: ['formal', 'friendly', 'concise', 'detailed'],
        default: 'formal',
      },
      language: { type: String, enum: ['en', 'ta', 'auto'], default: 'auto' },
    },
    aiProcessingConsent: { type: Boolean, default: false },
    aiConsentUpdatedAt: { type: Date, default: null },
    lastLoginAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const UserModel = mongoose.models.User || mongoose.model('User', userSchema);
