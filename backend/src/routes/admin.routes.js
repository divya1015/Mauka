import { Router } from 'express';
import {
  approveAllPending,
  approveOpportunity,
  createOpportunityDraft,
  createOrganization,
  createSource,
  expireOpportunity,
  getAdminMetrics,
  listAdminOpportunities,
  listAuditLogs,
  listOrganizations,
  listReports,
  listSources,
  rejectOpportunity,
  syncRapidEvents,
  syncRapidJSearch,
  syncRemotivePublicJobs,
  syncRssFeed,
  updateOpportunity,
} from '../controllers/admin.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  adminActionNotesSchema,
  adminCreateOpportunitySchema,
  adminUpdateOpportunitySchema,
} from '../validators/opportunity.validator.js';

const router = Router();

router.use(requireAuth, requireRole('admin'));

router.get('/metrics', getAdminMetrics);
router.post('/sync/remotive', syncRemotivePublicJobs);
router.post('/sync/rss', syncRssFeed);
router.post('/sync/events', syncRapidEvents);
router.post('/sync/jsearch', syncRapidJSearch);
router.get('/opportunities', listAdminOpportunities);
router.post('/opportunities', validate(adminCreateOpportunitySchema), createOpportunityDraft);
router.post('/opportunities/approve-all', approveAllPending);
router.patch('/opportunities/:id', validate(adminUpdateOpportunitySchema), updateOpportunity);
router.post('/opportunities/:id/approve', validate(adminActionNotesSchema), approveOpportunity);
router.post('/opportunities/:id/reject', validate(adminActionNotesSchema), rejectOpportunity);
router.post('/opportunities/:id/expire', validate(adminActionNotesSchema), expireOpportunity);
router.get('/audit-logs', listAuditLogs);
router.get('/reports', listReports);
router.get('/organizations', listOrganizations);
router.post('/organizations', createOrganization);
router.get('/sources', listSources);
router.post('/sources', createSource);

export default router;
