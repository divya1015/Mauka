import { Router } from 'express';
import { CATEGORIES, INDIA_STATES_AND_CITIES, SUPPORTED_LOCATIONS } from '../config/constants.js';

const router = Router();

router.get('/categories', (_req, res) => {
  res.status(200).json({ success: true, data: CATEGORIES });
});

router.get('/locations', (_req, res) => {
  res.status(200).json({ success: true, data: SUPPORTED_LOCATIONS });
});

router.get('/locations/india', (_req, res) => {
  res.status(200).json({ success: true, data: INDIA_STATES_AND_CITIES });
});

export default router;
