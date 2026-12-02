import { Router } from 'express';
import { saveOpportunity, unsaveOpportunity } from '../controllers/opportunity.controller.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.post('/:opportunityId', saveOpportunity);
router.delete('/:opportunityId', unsaveOpportunity);

export default router;
