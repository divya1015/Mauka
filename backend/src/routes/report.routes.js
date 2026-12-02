import { Router } from 'express';
import { createReport } from '../controllers/opportunity.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createReportSchema } from '../validators/opportunity.validator.js';

const router = Router();

router.use(requireAuth);

router.post('/', validate(createReportSchema), createReport);

export default router;
