import mongoose from 'mongoose';
import {
  CATEGORY_IDS,
  LISTING_STATUSES,
  OPPORTUNITY_MODES,
  VERIFICATION_STATUSES,
} from '../config/constants.js';

const opportunitySchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    category: { type: String, enum: CATEGORY_IDS, required: true },
    subcategory: { type: String, trim: true },
    description: { type: String, required: true, trim: true },
    organization: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization' },
    organizationName: { type: String, required: true, trim: true },
    source: { type: mongoose.Schema.Types.ObjectId, ref: 'Source' },
    sourceUrl: { type: String, required: true, trim: true },
    officialApplyUrl: { type: String, trim: true },
    offlineContactRoute: { type: String, trim: true },
    city: { type: String, default: 'Not specified', trim: true },
    state: { type: String, trim: true },
    address: { type: String, trim: true },
    mode: { type: String, enum: OPPORTUNITY_MODES, default: 'not_specified' },
    eligibility: {
      summary: { type: String, default: 'Not specified', trim: true },
      minAge: { type: Number, min: 0, max: 100 },
      maxAge: { type: Number, min: 0, max: 100 },
      educationLevels: { type: [String], default: [] },
      skills: { type: [String], default: [] },
    },
    experience: { type: String, default: 'Not specified', trim: true },
    compensation: {
      type: { type: String, enum: ['salary', 'stipend', 'prize', 'unpaid', 'not_specified'], default: 'not_specified' },
      amount: { type: String, trim: true },
      currency: { type: String, default: 'INR', trim: true },
      text: { type: String, default: 'Not specified', trim: true },
    },
    fees: {
      isPaid: { type: Boolean },
      amount: { type: String, trim: true },
      currency: { type: String, default: 'INR', trim: true },
      text: { type: String, default: 'Not specified', trim: true },
    },
    startDate: { type: Date },
    deadline: { type: Date },
    timezone: { type: String, default: 'Asia/Kolkata' },
    verificationStatus: { type: String, enum: VERIFICATION_STATUSES, default: 'pending' },
    listingStatus: { type: String, enum: LISTING_STATUSES, default: 'draft' },
    lastVerifiedAt: { type: Date },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

opportunitySchema.index({ listingStatus: 1, verificationStatus: 1, city: 1, category: 1, deadline: 1 });
opportunitySchema.index({ sourceUrl: 1, title: 1 });

export const Opportunity = mongoose.model('Opportunity', opportunitySchema);
