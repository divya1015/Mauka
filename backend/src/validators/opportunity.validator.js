import { z } from 'zod';
import {
  CATEGORY_IDS,
  LISTING_STATUSES,
  OPPORTUNITY_MODES,
  VERIFICATION_STATUSES,
} from '../config/constants.js';

const httpUrlSchema = z
  .string()
  .trim()
  .url()
  .refine((val) => val.startsWith('http://') || val.startsWith('https://'), {
    message: 'URL must start with http:// or https://',
  });

export const feedQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  category: z.enum(CATEGORY_IDS).optional(),
  state: z.string().trim().max(200).optional(),
  city: z.string().trim().max(300).optional(),
  mode: z.enum(OPPORTUNITY_MODES).optional(),
  forMySkills: z.coerce.boolean().optional(),
  closingSoon: z.coerce.boolean().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const adminCreateOpportunitySchema = z
  .object({
    title: z.string().trim().min(3).max(200),
    category: z.enum(CATEGORY_IDS),
    subcategory: z.string().trim().max(80).optional(),
    description: z.string().trim().min(10).max(5000),
    organization: z.string().trim().optional(),
    organizationName: z.string().trim().min(2).max(150),
    source: z.string().trim().optional(),
    sourceUrl: httpUrlSchema,
    officialApplyUrl: httpUrlSchema.optional(),
    offlineContactRoute: z.string().trim().max(300).optional(),
    city: z.string().trim().max(80).optional().default('Not specified'),
    state: z.string().trim().max(80).optional(),
    address: z.string().trim().max(300).optional(),
    mode: z.enum(OPPORTUNITY_MODES).optional().default('not_specified'),
    eligibility: z
      .object({
        summary: z.string().trim().max(500).optional().default('Not specified'),
        minAge: z.number().int().min(0).max(100).optional(),
        maxAge: z.number().int().min(0).max(100).optional(),
        educationLevels: z.array(z.string().trim().max(80)).optional().default([]),
        skills: z.array(z.string().trim().max(80)).optional().default([]),
      })
      .optional(),
    experience: z.string().trim().max(120).optional().default('Not specified'),
    compensation: z
      .object({
        type: z.enum(['salary', 'stipend', 'prize', 'unpaid', 'not_specified']).optional().default('not_specified'),
        amount: z.string().trim().max(80).optional(),
        currency: z.string().trim().max(10).optional().default('INR'),
        text: z.string().trim().max(120).optional().default('Not specified'),
      })
      .optional(),
    fees: z
      .object({
        isPaid: z.boolean().optional(),
        amount: z.string().trim().max(80).optional(),
        currency: z.string().trim().max(10).optional().default('INR'),
        text: z.string().trim().max(120).optional().default('Not specified'),
      })
      .optional(),
    startDate: z.coerce.date().optional(),
    deadline: z.coerce.date().optional(),
    timezone: z.string().trim().max(60).optional().default('Asia/Kolkata'),
  })
  .refine((data) => Boolean(data.officialApplyUrl || data.offlineContactRoute), {
    message: 'Provide either officialApplyUrl or offlineContactRoute',
    path: ['officialApplyUrl'],
  });

export const adminUpdateOpportunitySchema = adminCreateOpportunitySchema.innerType().partial().extend({
  listingStatus: z.enum(LISTING_STATUSES).optional(),
  verificationStatus: z.enum(VERIFICATION_STATUSES).optional(),
});

export const adminActionNotesSchema = z.object({
  notes: z.string().trim().max(1000).optional(),
});

export const createReportSchema = z.object({
  opportunityId: z.string().trim().min(1),
  reason: z.enum(['expired', 'incorrect', 'suspicious', 'misleading', 'duplicate', 'other']),
  notes: z.string().trim().max(1000).optional(),
});
