import mongoose from 'mongoose';
import { INDIA_STATES_AND_CITIES } from '../config/constants.js';
import { Opportunity } from '../models/Opportunity.js';
import { Report } from '../models/Report.js';
import { SavedOpportunity } from '../models/SavedOpportunity.js';
import { UserPreference } from '../models/UserPreference.js';
import { AppError } from '../middleware/errorHandler.js';

/**
 * Build the strict public-feed filter:
 * only approved + active listings whose deadline has not passed.
 */
export function buildPublicOpportunityFilter(query, now = new Date()) {
  const filter = {
    verificationStatus: 'approved',
    listingStatus: 'active',
    $or: [{ deadline: null }, { deadline: { $exists: false } }, { deadline: { $gte: now } }],
  };

  if (query.category) {
    filter.category = query.category;
  }
  if (query.city) {
    const cities = query.city
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean)
      .map((c) => new RegExp(`^${c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'));
    if (cities.length === 1) {
      filter.city = cities[0];
    } else if (cities.length > 1) {
      filter.city = { $in: cities };
    }
  } else if (query.state) {
    const stateRegex = new RegExp(`^${query.state.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
    const stateEntry = INDIA_STATES_AND_CITIES.find(
      (s) => s.state.toLowerCase() === query.state.trim().toLowerCase()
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
  if (query.mode) {
    filter.mode = query.mode;
  }
  if (query.q) {
    const escaped = query.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$and = [
      {
        $or: [
          { title: regex },
          { description: regex },
          { organizationName: regex },
          { subcategory: regex },
        ],
      },
    ];
  }

  if (query.closingSoon) {
    const sevenDaysLater = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    filter.$and = [
      ...(filter.$and || []),
      { deadline: { $gte: now, $lte: sevenDaysLater } },
    ];
  }

  return filter;
}

const GOAL_CATEGORY_MAP = {
  talent: ['talent_creative', 'events_experiences'],
  jobs: ['jobs', 'internships_training'],
  student: ['internships_training', 'competitions', 'scholarships_programmes', 'events_experiences'],
  everything: [],
};

function buildWordRegex(term) {
  const escaped = String(term).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`\\b${escaped}\\b`, 'i');
}

function scoreOpportunityForUser(opp, prefs) {
  if (!prefs) return 0;
  let score = 0;
  const preferredCats = GOAL_CATEGORY_MAP[prefs.primaryGoal] || [];
  if (preferredCats.includes(opp.category)) score += 2;

  const haystack = `${opp.title} ${opp.description} ${opp.subcategory || ''} ${opp.category}`;
  const terms = [...(prefs.skills || []), ...(prefs.interests || [])]
    .map((s) => String(s).trim())
    .filter((s) => s.length >= 2);

  for (const term of terms) {
    if (buildWordRegex(term).test(haystack)) score += 3;
  }
  return score;
}

export async function listPublicOpportunities(req, res, next) {
  try {
    const { page, limit, forMySkills } = req.query;
    const filter = buildPublicOpportunityFilter(req.query);
    const skip = (page - 1) * limit;

    let prefs = null;
    if (req.user) {
      prefs = await UserPreference.findOne({ user: req.user._id }).lean();
    }

    if (forMySkills) {
      if (!prefs) {
        return res.status(200).json({
          success: true,
          data: [],
          pagination: { page, limit, total: 0, totalPages: 1 },
        });
      }

      const terms = [...(prefs.skills || []), ...(prefs.interests || [])]
        .map((s) => String(s).trim())
        .filter((s) => s.length >= 2)
        .map(buildWordRegex);
      const preferredCats = GOAL_CATEGORY_MAP[prefs.primaryGoal] || [];

      if (preferredCats.length > 0 && !req.query.category) {
        filter.category = { $in: preferredCats };
      }

      if (terms.length > 0) {
        filter.$and = [
          ...(filter.$and || []),
          {
            $or: [
              { title: { $in: terms } },
              { description: { $in: terms } },
              { subcategory: { $in: terms } },
            ],
          },
        ];
      }
    }

    const [rawItems, total] = await Promise.all([
      Opportunity.find(filter)
        .sort({ deadline: 1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Opportunity.countDocuments(filter),
    ]);

    const items = prefs
      ? [...rawItems]
        .map((item) => ({ item, score: scoreOpportunityForUser(item, prefs) }))
        .sort((a, b) => b.score - a.score)
        .map(({ item, score }) => ({ ...item, matchedUserSkills: score > 0 }))
      : rawItems;

    return res.status(200).json({
      success: true,
      data: items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getPublicOpportunityById(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return next(new AppError('Invalid opportunity ID', 400, 'INVALID_ID'));
    }

    const opportunity = await Opportunity.findOne({
      _id: id,
      verificationStatus: 'approved',
      listingStatus: 'active',
    }).lean();

    if (!opportunity) {
      return next(new AppError('Opportunity not found', 404, 'NOT_FOUND'));
    }

    return res.status(200).json({
      success: true,
      data: opportunity,
    });
  } catch (err) {
    return next(err);
  }
}

export async function saveOpportunity(req, res, next) {
  try {
    const { opportunityId } = req.params;
    if (!mongoose.isValidObjectId(opportunityId)) {
      return next(new AppError('Invalid opportunity ID', 400, 'INVALID_ID'));
    }

    const exists = await Opportunity.exists({
      _id: opportunityId,
      verificationStatus: 'approved',
      listingStatus: 'active',
    });
    if (!exists) {
      return next(new AppError('Opportunity not found', 404, 'NOT_FOUND'));
    }

    const status = req.body?.status === 'applied' ? 'applied' : 'saved';
    const update = {
      $setOnInsert: { user: req.user._id, opportunity: opportunityId },
      $set: {
        status,
        ...(status === 'applied' ? { appliedAt: new Date() } : {}),
      },
    };

    const saved = await SavedOpportunity.findOneAndUpdate(
      { user: req.user._id, opportunity: opportunityId },
      update,
      { upsert: true, new: true }
    ).lean();

    return res.status(201).json({ success: true, data: saved });
  } catch (err) {
    return next(err);
  }
}

export async function unsaveOpportunity(req, res, next) {
  try {
    const { opportunityId } = req.params;
    if (!mongoose.isValidObjectId(opportunityId)) {
      return next(new AppError('Invalid opportunity ID', 400, 'INVALID_ID'));
    }

    await SavedOpportunity.deleteOne({ user: req.user._id, opportunity: opportunityId });
    return res.status(200).json({ success: true, data: { removed: true } });
  } catch (err) {
    return next(err);
  }
}

export async function submitPublicOpportunity(req, res, next) {
  try {
    const opp = await Opportunity.create({
      ...req.body,
      verificationStatus: 'pending',
      listingStatus: 'draft',
    });
    return res.status(201).json({
      success: true,
      data: {
        id: opp._id,
        title: opp.title,
        verificationStatus: opp.verificationStatus,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function createReport(req, res, next) {
  try {
    const { opportunityId, reason, notes } = req.body;
    if (!mongoose.isValidObjectId(opportunityId)) {
      return next(new AppError('Invalid opportunity ID', 400, 'INVALID_ID'));
    }

    const exists = await Opportunity.exists({ _id: opportunityId });
    if (!exists) {
      return next(new AppError('Opportunity not found', 404, 'NOT_FOUND'));
    }

    const report = await Report.create({
      reporter: req.user._id,
      opportunity: opportunityId,
      reason,
      notes,
    });

    return res.status(201).json({ success: true, data: report });
  } catch (err) {
    return next(err);
  }
}
