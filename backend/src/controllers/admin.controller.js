import mongoose from 'mongoose';
import { INDIA_STATES_AND_CITIES } from '../config/constants.js';
import { Opportunity } from '../models/Opportunity.js';
import { Organization } from '../models/Organization.js';
import { Report } from '../models/Report.js';
import { Source } from '../models/Source.js';
import { User } from '../models/User.js';
import { VerificationLog } from '../models/VerificationLog.js';
import { AppError } from '../middleware/errorHandler.js';
import { syncJSearchJobs, syncRapidApiEvents } from '../services/rapidApiSync.service.js';
import { importRssFeedUrl } from '../services/rssSync.service.js';

async function recordLog({ opportunityId, reviewerId, action, notes }) {
  await VerificationLog.create({
    opportunity: opportunityId,
    reviewer: reviewerId,
    action,
    notes,
  });
}

export async function getAdminMetrics(_req, res, next) {
  try {
    const [activeCount, pendingCount, expiredCount, openReportsCount, byCategory, byCity] =
      await Promise.all([
        Opportunity.countDocuments({ listingStatus: 'active', verificationStatus: 'approved' }),
        Opportunity.countDocuments({ verificationStatus: 'pending' }),
        Opportunity.countDocuments({ listingStatus: 'expired' }),
        Report.countDocuments({ reviewStatus: 'pending' }),
        Opportunity.aggregate([
          { $match: { listingStatus: 'active', verificationStatus: 'approved' } },
          { $group: { _id: '$category', count: { $sum: 1 } } },
          { $sort: { count: -1 } },
        ]),
        Opportunity.aggregate([
          { $match: { listingStatus: 'active', verificationStatus: 'approved' } },
          { $group: { _id: '$city', count: { $sum: 1 } } },
          { $sort: { count: -1 } },
          { $limit: 6 },
        ]),
      ]);

    return res.status(200).json({
      success: true,
      data: {
        activeListings: activeCount,
        pendingReview: pendingCount,
        expiredListings: expiredCount,
        openReports: openReportsCount,
        categoryBreakdown: byCategory.map((c) => ({ category: c._id, count: c.count })),
        topCities: byCity.map((c) => ({ city: c._id || 'Not specified', count: c.count })),
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function listAdminOpportunities(req, res, next) {
  try {
    const { verificationStatus, listingStatus, category, state, city, q, page = 1, limit = 50 } = req.query;
    const filter = {};
    if (verificationStatus) filter.verificationStatus = verificationStatus;
    if (listingStatus) filter.listingStatus = listingStatus;
    if (category) filter.category = category;
    if (city) {
      filter.city = new RegExp(`^${String(city).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
    } else if (state) {
      const stateRegex = new RegExp(`^${String(state).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
      const stateEntry = INDIA_STATES_AND_CITIES.find(
        (s) => s.state.toLowerCase() === String(state).trim().toLowerCase()
      );
      const stateCities = (stateEntry?.cities || []).map(
        (c) => new RegExp(`^${c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i')
      );
      filter.$and = [
        ...(filter.$and || []),
        {
          $or: [
            { state: stateRegex },
            ...(stateCities.length > 0 ? [{ city: { $in: stateCities } }] : []),
          ],
        },
      ];
    }
    if (q) {
      const escaped = String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      filter.$or = [
        { title: regex },
        { description: regex },
        { subcategory: regex },
        { organizationName: regex },
      ];
    }

    const numericPage = Math.max(1, Number(page) || 1);
    const numericLimit = Math.min(100, Math.max(1, Number(limit) || 50));
    const skip = (numericPage - 1) * numericLimit;

    const [items, total] = await Promise.all([
      Opportunity.find(filter).sort({ updatedAt: -1 }).skip(skip).limit(numericLimit).lean(),
      Opportunity.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      data: items,
      pagination: {
        page: numericPage,
        limit: numericLimit,
        total,
        totalPages: Math.ceil(total / numericLimit) || 1,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function syncRemotivePublicJobs(req, res, next) {
  try {
    const response = await fetch('https://remotive.com/api/remote-jobs?limit=10');
    if (!response.ok) {
      return next(new AppError(`Public source returned ${response.status}`, 502, 'SOURCE_ERROR'));
    }
    const payload = await response.json();
    const jobs = Array.isArray(payload?.jobs) ? payload.jobs.slice(0, 10) : [];

    let created = 0;
    let skipped = 0;

    for (const job of jobs) {
      const sourceUrl = String(job.url || '').trim();
      const title = String(job.title || '').trim();
      const organizationName = String(job.company_name || '').trim();
      const cleanDesc = String(job.description || '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 2000);

      if (!sourceUrl || !title || !organizationName || cleanDesc.length < 10) {
        skipped += 1;
        continue;
      }

      const exists = await Opportunity.exists({ sourceUrl });
      if (exists) {
        skipped += 1;
        continue;
      }

      const opp = await Opportunity.create({
        title,
        category: 'jobs',
        subcategory: 'remote',
        description: cleanDesc,
        organizationName,
        sourceUrl,
        officialApplyUrl: sourceUrl,
        city: String(job.candidate_required_location || '').trim() || 'Remote',
        mode: 'online',
        compensation: {
          type: job.salary ? 'salary' : 'not_specified',
          text: String(job.salary || '').trim() || 'Not specified',
        },
        fees: { isPaid: false, text: 'Free' },
        verificationStatus: 'approved',
        listingStatus: 'active',
        lastVerifiedAt: new Date(),
        createdBy: req.user._id,
        reviewedBy: req.user._id,
      });

      await recordLog({
        opportunityId: opp._id,
        reviewerId: req.user._id,
        action: 'approved',
        notes: 'Imported and published from Remotive public API by admin',
      });
      created += 1;
    }

    return res.status(200).json({
      success: true,
      data: { created, skipped },
    });
  } catch (err) {
    return next(err);
  }
}

export async function syncRssFeed(req, res, next) {
  try {
    const feedUrl = String(req.body?.feedUrl || '').trim();
    if (!feedUrl.startsWith('http://') && !feedUrl.startsWith('https://')) {
      return next(new AppError('Valid RSS/Atom feedUrl (http/https) is required', 400, 'INVALID_URL'));
    }

    const result = await importRssFeedUrl(feedUrl, {
      category: req.body?.category,
      city: req.body?.city,
      reviewerId: req.user._id,
    });

    // Save feed in Source registry so autoSync keeps refreshing it every 6 hours
    await Source.findOneAndUpdate(
      { officialUrl: feedUrl },
      {
        $setOnInsert: {
          name: `RSS Feed (${req.body?.city || 'India'})`,
          sourceType: 'competition_platform',
          officialUrl: feedUrl,
          accessMethod: 'rss_auto_sync',
          termsNotes: req.body?.city || 'Not specified',
          enabled: true,
        },
        $set: { lastCheckedAt: new Date() },
      },
      { upsert: true }
    );

    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
}

export async function syncRapidEvents(req, res, next) {
  try {
    const result = await syncRapidApiEvents({
      query: req.body?.query || 'events in Jaipur',
      defaultCity: req.body?.city || 'Jaipur',
      defaultState: req.body?.state || 'Rajasthan',
      reviewerId: req.user._id,
    });
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
}

export async function syncRapidJSearch(req, res, next) {
  try {
    const city = req.body?.city || 'Jaipur';
    const state = req.body?.state || '';
    const result = await syncJSearchJobs({
      query: req.body?.query || `jobs in ${city}, India`,
      defaultCity: city,
      defaultState: state,
      reviewerId: req.user._id,
    });
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
}

export async function createOpportunityDraft(req, res, next) {
  try {
    const opportunity = await Opportunity.create({
      ...req.body,
      verificationStatus: 'approved',
      listingStatus: 'active',
      lastVerifiedAt: new Date(),
      createdBy: req.user._id,
      reviewedBy: req.user._id,
    });

    await recordLog({
      opportunityId: opportunity._id,
      reviewerId: req.user._id,
      action: 'approved',
      notes: 'Created and published directly by admin',
    });

    return res.status(201).json({ success: true, data: opportunity });
  } catch (err) {
    return next(err);
  }
}

export async function updateOpportunity(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return next(new AppError('Invalid opportunity ID', 400, 'INVALID_ID'));
    }

    const updated = await Opportunity.findByIdAndUpdate(
      id,
      { $set: req.body },
      { new: true, runValidators: true }
    );
    if (!updated) {
      return next(new AppError('Opportunity not found', 404, 'NOT_FOUND'));
    }

    await recordLog({
      opportunityId: updated._id,
      reviewerId: req.user._id,
      action: 'updated',
      notes: 'Updated by admin',
    });

    return res.status(200).json({ success: true, data: updated });
  } catch (err) {
    return next(err);
  }
}

export async function approveAllPending(req, res, next) {
  try {
    const now = new Date();
    const result = await Opportunity.updateMany(
      { verificationStatus: 'pending' },
      {
        $set: {
          verificationStatus: 'approved',
          listingStatus: 'active',
          lastVerifiedAt: now,
          reviewedBy: req.user._id,
        },
      }
    );

    return res.status(200).json({
      success: true,
      data: { approvedCount: result.modifiedCount || 0 },
    });
  } catch (err) {
    return next(err);
  }
}

export async function approveOpportunity(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return next(new AppError('Invalid opportunity ID', 400, 'INVALID_ID'));
    }

    const updated = await Opportunity.findByIdAndUpdate(
      id,
      {
        $set: {
          verificationStatus: 'approved',
          listingStatus: 'active',
          lastVerifiedAt: new Date(),
          reviewedBy: req.user._id,
        },
      },
      { new: true }
    );
    if (!updated) {
      return next(new AppError('Opportunity not found', 404, 'NOT_FOUND'));
    }

    await recordLog({
      opportunityId: updated._id,
      reviewerId: req.user._id,
      action: 'approved',
      notes: req.body?.notes || 'Verified against source and published',
    });

    return res.status(200).json({ success: true, data: updated });
  } catch (err) {
    return next(err);
  }
}

export async function rejectOpportunity(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return next(new AppError('Invalid opportunity ID', 400, 'INVALID_ID'));
    }

    const updated = await Opportunity.findByIdAndUpdate(
      id,
      {
        $set: {
          verificationStatus: 'rejected',
          listingStatus: 'rejected',
          lastVerifiedAt: new Date(),
          reviewedBy: req.user._id,
        },
      },
      { new: true }
    );
    if (!updated) {
      return next(new AppError('Opportunity not found', 404, 'NOT_FOUND'));
    }

    await recordLog({
      opportunityId: updated._id,
      reviewerId: req.user._id,
      action: 'rejected',
      notes: req.body?.notes || 'Rejected during review',
    });

    return res.status(200).json({ success: true, data: updated });
  } catch (err) {
    return next(err);
  }
}

export async function expireOpportunity(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return next(new AppError('Invalid opportunity ID', 400, 'INVALID_ID'));
    }

    const updated = await Opportunity.findByIdAndUpdate(
      id,
      { $set: { listingStatus: 'expired', reviewedBy: req.user._id } },
      { new: true }
    );
    if (!updated) {
      return next(new AppError('Opportunity not found', 404, 'NOT_FOUND'));
    }

    await recordLog({
      opportunityId: updated._id,
      reviewerId: req.user._id,
      action: 'expired',
      notes: req.body?.notes || 'Marked expired by admin',
    });

    return res.status(200).json({ success: true, data: updated });
  } catch (err) {
    return next(err);
  }
}

export async function listUsers(_req, res, next) {
  try {
    const users = await User.find()
      .select('name email role city state isActive createdAt')
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    return res.status(200).json({ success: true, data: users });
  } catch (err) {
    return next(err);
  }
}

export async function updateUserRole(req, res, next) {
  try {
    const { id } = req.params;
    const role = req.body?.role;
    if (!mongoose.isValidObjectId(id) || !['user', 'admin'].includes(role)) {
      return next(new AppError('Valid user ID and role (user/admin) required', 400, 'INVALID_INPUT'));
    }

    const updated = await User.findByIdAndUpdate(
      id,
      { $set: { role } },
      { new: true }
    )
      .select('name email role city state isActive')
      .lean();

    if (!updated) {
      return next(new AppError('User not found', 404, 'NOT_FOUND'));
    }
    return res.status(200).json({ success: true, data: updated });
  } catch (err) {
    return next(err);
  }
}

export async function listAuditLogs(req, res, next) {
  try {
    const logs = await VerificationLog.find()
      .sort({ timestamp: -1 })
      .limit(100)
      .populate('opportunity', 'title')
      .populate('reviewer', 'name email')
      .lean();
    return res.status(200).json({ success: true, data: logs });
  } catch (err) {
    return next(err);
  }
}

export async function listReports(_req, res, next) {
  try {
    const reports = await Report.find()
      .sort({ createdAt: -1 })
      .limit(100)
      .populate('opportunity', 'title listingStatus')
      .populate('reporter', 'name email')
      .lean();
    return res.status(200).json({ success: true, data: reports });
  } catch (err) {
    return next(err);
  }
}

export async function listOrganizations(_req, res, next) {
  try {
    const orgs = await Organization.find().sort({ name: 1 }).lean();
    return res.status(200).json({ success: true, data: orgs });
  } catch (err) {
    return next(err);
  }
}

export async function createOrganization(req, res, next) {
  try {
    const org = await Organization.create(req.body);
    return res.status(201).json({ success: true, data: org });
  } catch (err) {
    return next(err);
  }
}

export async function listSources(_req, res, next) {
  try {
    const sources = await Source.find().sort({ name: 1 }).lean();
    return res.status(200).json({ success: true, data: sources });
  } catch (err) {
    return next(err);
  }
}

export async function createSource(req, res, next) {
  try {
    const source = await Source.create(req.body);
    return res.status(201).json({ success: true, data: source });
  } catch (err) {
    return next(err);
  }
}

export async function updateSource(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return next(new AppError('Invalid source ID', 400, 'INVALID_ID'));
    }
    const updated = await Source.findByIdAndUpdate(
      id,
      { $set: { enabled: Boolean(req.body?.enabled) } },
      { new: true }
    ).lean();
    if (!updated) {
      return next(new AppError('Source not found', 404, 'NOT_FOUND'));
    }
    return res.status(200).json({ success: true, data: updated });
  } catch (err) {
    return next(err);
  }
}

export async function deleteSource(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return next(new AppError('Invalid source ID', 400, 'INVALID_ID'));
    }
    await Source.deleteOne({ _id: id });
    return res.status(200).json({ success: true, data: { deleted: true } });
  } catch (err) {
    return next(err);
  }
}

export async function deleteOpportunity(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return next(new AppError('Invalid opportunity ID', 400, 'INVALID_ID'));
    }
    await Opportunity.deleteOne({ _id: id });
    return res.status(200).json({ success: true, data: { deleted: true } });
  } catch (err) {
    return next(err);
  }
}
