import mongoose from 'mongoose';

const sourceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    sourceType: {
      type: String,
      enum: [
        'government_portal',
        'company_career',
        'college_website',
        'competition_platform',
        'direct_submission',
        'manual_research',
      ],
      required: true,
    },
    officialUrl: { type: String, required: true, trim: true },
    accessMethod: { type: String, default: 'manual', trim: true },
    termsNotes: { type: String, trim: true },
    lastCheckedAt: { type: Date },
    enabled: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Source = mongoose.model('Source', sourceSchema);
