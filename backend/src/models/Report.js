import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema(
  {
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    opportunity: { type: mongoose.Schema.Types.ObjectId, ref: 'Opportunity', required: true },
    reason: {
      type: String,
      enum: ['expired', 'incorrect', 'suspicious', 'misleading', 'duplicate', 'other'],
      required: true,
    },
    notes: { type: String, trim: true, maxlength: 1000 },
    reviewStatus: {
      type: String,
      enum: ['pending', 'reviewed', 'resolved', 'dismissed'],
      default: 'pending',
    },
    resolution: { type: String, trim: true, maxlength: 1000 },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

reportSchema.index({ reviewStatus: 1, createdAt: -1 });

export const Report = mongoose.model('Report', reportSchema);
