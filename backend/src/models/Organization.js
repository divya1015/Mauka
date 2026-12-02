import mongoose from 'mongoose';

const organizationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    website: { type: String, trim: true },
    type: {
      type: String,
      enum: ['company', 'college', 'government', 'ngo', 'organizer', 'other'],
      default: 'other',
    },
    city: { type: String, trim: true },
    state: { type: String, trim: true },
    contactEmail: { type: String, trim: true, lowercase: true },
    verificationState: {
      type: String,
      enum: ['unverified', 'verified', 'flagged'],
      default: 'unverified',
    },
  },
  { timestamps: true }
);

organizationSchema.index({ name: 1, city: 1 });

export const Organization = mongoose.model('Organization', organizationSchema);
