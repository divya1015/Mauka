import mongoose from 'mongoose';

const verificationLogSchema = new mongoose.Schema(
  {
    opportunity: { type: mongoose.Schema.Types.ObjectId, ref: 'Opportunity', required: true },
    reviewer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    action: {
      type: String,
      enum: ['created', 'updated', 'approved', 'rejected', 'needs_recheck', 'expired', 'unpublished'],
      required: true,
    },
    notes: { type: String, trim: true, maxlength: 1000 },
    timestamp: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

verificationLogSchema.index({ opportunity: 1, timestamp: -1 });

export const VerificationLog = mongoose.model('VerificationLog', verificationLogSchema);
