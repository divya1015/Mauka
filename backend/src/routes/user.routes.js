import { Router } from 'express';
import {
  deleteMe,
  getMe,
  listSavedOpportunities,
  saveOnboarding,
  updateMe,
} from '../controllers/user.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { onboardingSchema, updateProfileSchema } from '../validators/user.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/me', getMe);
router.patch('/me', validate(updateProfileSchema), updateMe);
router.delete('/me', deleteMe);
router.post('/onboarding', validate(onboardingSchema), saveOnboarding);
router.get('/saved', listSavedOpportunities);

export default router;
