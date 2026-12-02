import { Router } from 'express';
import {
  getPublicOpportunityById,
  listPublicOpportunities,
  submitPublicOpportunity,
} from '../controllers/opportunity.controller.js';
import { optionalAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { adminCreateOpportunitySchema, feedQuerySchema } from '../validators/opportunity.validator.js';

const router = Router();

router.get('/', optionalAuth, validate(feedQuerySchema, 'query'), listPublicOpportunities);
router.post('/submit', validate(adminCreateOpportunitySchema), submitPublicOpportunity);
router.get('/:id', getPublicOpportunityById);

export default router;
