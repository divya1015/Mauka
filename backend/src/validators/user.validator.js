import { z } from 'zod';
import { PRIMARY_GOALS } from '../config/constants.js';

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  age: z.number().int().min(10).max(100).optional(),
  gender: z.enum(['male', 'female', 'other', 'prefer_not_to_say']).optional(),
  city: z.string().trim().min(2).max(80).optional(),
  state: z.string().trim().min(2).max(80).optional(),
  educationLevel: z.string().trim().max(100).optional(),
  qualification: z.string().trim().max(150).optional(),
});

export const onboardingSchema = z.object({
  primaryGoal: z.enum(PRIMARY_GOALS),
  city: z.string().trim().min(2).max(80).optional().default('Jaipur'),
  gender: z.enum(['male', 'female', 'other', 'prefer_not_to_say']).optional(),
  age: z.number().int().min(10).max(100).optional(),
  educationLevel: z.string().trim().max(100).optional(),
  qualification: z.string().trim().max(150).optional(),
  interests: z.array(z.string().trim().max(60)).max(30).optional().default([]),
  skills: z.array(z.string().trim().max(60)).max(30).optional().default([]),
  preferredOpportunityTypes: z.array(z.string().trim().max(60)).max(20).optional().default([]),
  preferredCities: z.array(z.string().trim().max(80)).max(15).optional().default(['Jaipur']),
  talentProfile: z
    .object({
      portfolioLinks: z.array(z.string().url()).max(10).optional().default([]),
    })
    .optional(),
  jobProfile: z
    .object({
      field: z.string().trim().max(100).optional(),
      experienceLevel: z.enum(['fresher', 'experienced', 'not_specified']).optional(),
      yearsOfExperience: z.number().min(0).max(60).optional(),
      expectedSalaryRange: z.string().trim().max(80).optional(),
      workTypes: z.array(z.string().trim().max(40)).max(10).optional().default([]),
    })
    .optional(),
  studentProfile: z
    .object({
      educationLevel: z.string().trim().max(100).optional(),
      courseOrStream: z.string().trim().max(120).optional(),
      graduationYear: z.number().int().min(1990).max(2040).optional(),
    })
    .optional(),
});
