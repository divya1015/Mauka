import mongoose from 'mongoose';
import { PRIMARY_GOALS } from '../config/constants.js';

const userPreferenceSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    primaryGoal: { type: String, enum: PRIMARY_GOALS, required: true },
    interests: { type: [String], default: [] },
    skills: { type: [String], default: [] },
    preferredOpportunityTypes: { type: [String], default: [] },
    preferredCities: { type: [String], default: ['Jaipur'] },
    talentProfile: {
      portfolioLinks: { type: [String], default: [] },
    },
    jobProfile: {
      field: { type: String, trim: true },
      experienceLevel: { type: String, enum: ['fresher', 'experienced', 'not_specified'], default: 'not_specified' },
      yearsOfExperience: { type: Number, min: 0, max: 60 },
      expectedSalaryRange: { type: String, trim: true },
      workTypes: { type: [String], default: [] },
    },
    studentProfile: {
      educationLevel: { type: String, trim: true },
      courseOrStream: { type: String, trim: true },
      graduationYear: { type: Number, min: 1990, max: 2040 },
    },
    notificationSettings: {
      newOpportunities: { type: Boolean, default: true },
      deadlineReminders: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

export const UserPreference = mongoose.model('UserPreference', userPreferenceSchema);
