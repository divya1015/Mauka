import { Notification } from '../models/Notification.js';
import { Opportunity } from '../models/Opportunity.js';
import { SavedOpportunity } from '../models/SavedOpportunity.js';
import { Source } from '../models/Source.js';
import { syncJSearchJobs, syncRapidApiEvents } from './rapidApiSync.service.js';
import { importRssFeedUrl } from './rssSync.service.js';

function cleanText(raw, maxLen = 2000) {
  return String(raw || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

async function upsertApproved(record) {
  const exists = await Opportunity.exists({ sourceUrl: record.sourceUrl });
  if (exists) return false;
  await Opportunity.create({
    ...record,
    verificationStatus: 'approved',
    listingStatus: 'active',
    lastVerifiedAt: new Date(),
  });
  return true;
}

async function syncBuiltInSources() {
  let created = 0;

  // 1. Remotive Public Jobs
  try {
    const res = await fetch('https://remotive.com/api/remote-jobs?limit=20');
    if (res.ok) {
      const payload = await res.json();
      for (const job of (payload?.jobs || []).slice(0, 20)) {
        const sourceUrl = String(job.url || '').trim();
        const title = String(job.title || '').trim();
        const organizationName = String(job.company_name || '').trim();
        const description = cleanText(job.description);
        if (!sourceUrl || !title || !organizationName || description.length < 10) continue;
        if (await upsertApproved({
          title,
          category: 'jobs',
          subcategory: 'remote',
          description,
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
        })) created += 1;
      }
    }
  } catch (err) {
    console.warn('[AutoSync] Remotive skipped:', err.message);
  }

  // 2. Arbeitnow Jobs & Internships
  try {
    const res = await fetch('https://www.arbeitnow.com/api/job-board-api');
    if (res.ok) {
      const payload = await res.json();
      for (const job of (payload?.data || []).slice(0, 15)) {
        const sourceUrl = String(job.url || '').trim();
        const title = String(job.title || '').trim();
        const organizationName = String(job.company_name || '').trim();
        const description = cleanText(job.description);
        if (!sourceUrl || !title || !organizationName || description.length < 10) continue;
        const isIntern = title.toLowerCase().includes('intern');
        if (await upsertApproved({
          title,
          category: isIntern ? 'internships_training' : 'jobs',
          subcategory: isIntern ? 'paid_internship' : (job.remote ? 'remote' : 'full_time'),
          description,
          organizationName,
          sourceUrl,
          officialApplyUrl: sourceUrl,
          city: String(job.location || '').trim() || (job.remote ? 'Remote' : 'Not specified'),
          mode: job.remote ? 'online' : 'not_specified',
          fees: { isPaid: false, text: 'Free' },
        })) created += 1;
      }
    }
  } catch (err) {
    console.warn('[AutoSync] Arbeitnow skipped:', err.message);
  }

  // 3. The Muse Public Jobs & Internships
  try {
    const res = await fetch('https://www.themuse.com/api/public/jobs?page=1');
    if (res.ok) {
      const payload = await res.json();
      for (const job of (payload?.results || []).slice(0, 15)) {
        const sourceUrl = String(job.refs?.landing_page || '').trim();
        const title = String(job.name || '').trim();
        const organizationName = String(job.company?.name || '').trim();
        const description = cleanText(job.contents);
        if (!sourceUrl || !title || !organizationName || description.length < 10) continue;
        const isIntern = title.toLowerCase().includes('intern');
        const loc = job.locations?.[0]?.name || 'Not specified';
        if (await upsertApproved({
          title,
          category: isIntern ? 'internships_training' : 'jobs',
          subcategory: isIntern ? 'paid_internship' : 'full_time',
          description,
          organizationName,
          sourceUrl,
          officialApplyUrl: sourceUrl,
          city: loc,
          mode: loc.toLowerCase().includes('remote') ? 'online' : 'not_specified',
          fees: { isPaid: false, text: 'Free' },
        })) created += 1;
      }
    }
  } catch (err) {
    console.warn('[AutoSync] The Muse skipped:', err.message);
  }

  // 4. Himalayas Public Remote Jobs
  try {
    const res = await fetch('https://himalayas.app/jobs/api?limit=15');
    if (res.ok) {
      const payload = await res.json();
      for (const job of (payload?.jobs || []).slice(0, 15)) {
        const sourceUrl = String(job.applicationLink || job.guid || '').trim();
        const title = String(job.title || '').trim();
        const organizationName = String(job.companyName || '').trim();
        const description = cleanText(job.description || job.excerpt);
        if (!sourceUrl || !title || !organizationName || description.length < 10) continue;
        if (await upsertApproved({
          title,
          category: 'jobs',
          subcategory: 'remote',
          description,
          organizationName,
          sourceUrl,
          officialApplyUrl: sourceUrl,
          city: (job.locationRestrictions && job.locationRestrictions[0]) || 'Remote',
          mode: 'online',
          fees: { isPaid: false, text: 'Free' },
        })) created += 1;
      }
    }
  } catch (err) {
    console.warn('[AutoSync] Himalayas skipped:', err.message);
  }

  // 5. Devpost Open Hackathons
  try {
    const res = await fetch('https://devpost.com/api/hackathons?per_page=15&status[]=open');
    if (res.ok) {
      const payload = await res.json();
      for (const h of (payload?.hackathons || []).slice(0, 15)) {
        const sourceUrl = String(h.url || '').trim();
        const title = String(h.title || '').trim();
        const organizationName = String(h.organization_name || 'Devpost Organizer').trim();
        const prizeText = cleanText(h.prize_amount, 120) || 'Not specified';
        const description = cleanText(`${title} hosted by ${organizationName}. Submission: ${h.submission_period_dates || 'See official page'}.`);
        if (!sourceUrl || !title || description.length < 10) continue;
        const locationTitle = String(h.displayed_location?.location || '').trim() || 'Online';
        if (await upsertApproved({
          title,
          category: 'competitions',
          subcategory: 'hackathons',
          description,
          organizationName,
          sourceUrl,
          officialApplyUrl: sourceUrl,
          city: locationTitle,
          mode: locationTitle.toLowerCase().includes('online') ? 'online' : 'hybrid',
          compensation: { type: prizeText !== 'Not specified' ? 'prize' : 'not_specified', text: prizeText },
          fees: { text: 'Not specified' },
        })) created += 1;
      }
    }
  } catch (err) {
    console.warn('[AutoSync] Devpost skipped:', err.message);
  }

  // 6. Codeforces Upcoming Coding Contests
  try {
    const res = await fetch('https://codeforces.com/api/contest.list?gym=false');
    if (res.ok) {
      const payload = await res.json();
      if (payload?.status === 'OK') {
        for (const c of (payload.result || []).filter((x) => x.phase === 'BEFORE').slice(0, 8)) {
          const sourceUrl = `https://codeforces.com/contests/${c.id}`;
          const title = String(c.name || '').trim();
          const description = `Official competitive programming contest on Codeforces (${c.type || 'ICPC'}). Duration: ${Math.round((c.durationSeconds || 0) / 60)} minutes.`;
          if (await upsertApproved({
            title,
            category: 'competitions',
            subcategory: 'coding',
            description,
            organizationName: 'Codeforces',
            sourceUrl,
            officialApplyUrl: sourceUrl,
            city: 'Online',
            mode: 'online',
            startDate: c.startTimeSeconds ? new Date(c.startTimeSeconds * 1000) : undefined,
            fees: { isPaid: false, text: 'Free' },
          })) created += 1;
        }
      }
    }
  } catch (err) {
    console.warn('[AutoSync] Codeforces skipped:', err.message);
  }

  // 7. Opportunity Desk Official RSS
  try {
    const rssRes = await importRssFeedUrl('https://opportunitydesk.org/feed/', { city: 'Online / Global' });
    created += rssRes.created;
  } catch (err) {
    console.warn('[AutoSync] OpportunityDesk skipped:', err.message);
  }

  // 8. RapidAPI Real-Time Events (only if RAPIDAPI_KEY is configured)
  if (process.env.RAPIDAPI_KEY) {
    const eventQueries = [
      { query: 'events in Jaipur', defaultCity: 'Jaipur', defaultState: 'Rajasthan' },
      { query: 'music in Jaipur', defaultCity: 'Jaipur', defaultState: 'Rajasthan' },
      { query: 'events in Delhi', defaultCity: 'New Delhi', defaultState: 'Delhi' },
      { query: 'events in Mumbai', defaultCity: 'Mumbai', defaultState: 'Maharashtra' },
    ];
    for (const q of eventQueries) {
      try {
        const evRes = await syncRapidApiEvents(q);
        created += evRes.created;
      } catch (err) {
        console.warn(`[AutoSync] RapidAPI (${q.query}) skipped:`, err.message);
      }
    }

    const jsearchQueries = [
      { query: 'jobs in Jaipur, India', defaultCity: 'Jaipur', defaultState: 'Rajasthan' },
      { query: 'internships in Jaipur, India', defaultCity: 'Jaipur', defaultState: 'Rajasthan' },
    ];
    for (const jq of jsearchQueries) {
      try {
        const jsRes = await syncJSearchJobs(jq);
        created += jsRes.created;
      } catch (err) {
        console.warn(`[AutoSync] JSearch (${jq.query}) skipped:`, err.message);
      }
    }
  }

  return created;
}

export async function expireOutdatedOpportunities(now = new Date()) {
  const result = await Opportunity.updateMany(
    { listingStatus: 'active', deadline: { $lt: now } },
    { $set: { listingStatus: 'expired' } }
  );
  return result.modifiedCount || 0;
}

export async function createDeadlineReminders(now = new Date()) {
  const threeDaysLater = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
  const closingSoonOpps = await Opportunity.find({
    listingStatus: 'active',
    verificationStatus: 'approved',
    deadline: { $gte: now, $lte: threeDaysLater },
  })
    .select('_id title deadline')
    .lean();

  let sent = 0;
  for (const opp of closingSoonOpps) {
    const savedBy = await SavedOpportunity.find({ opportunity: opp._id, status: 'saved' })
      .select('user')
      .lean();
    for (const entry of savedBy) {
      const alreadyNotified = await Notification.exists({
        user: entry.user,
        opportunity: opp._id,
        type: 'deadline_reminder',
      });
      if (alreadyNotified) continue;

      await Notification.create({
        user: entry.user,
        opportunity: opp._id,
        type: 'deadline_reminder',
        title: 'Deadline Closing Soon',
        message: `"${opp.title}" closes on ${new Date(opp.deadline).toDateString()}. Apply before it expires!`,
      });
      sent += 1;
    }
  }
  return sent;
}

export async function runAutoSync() {
  const expiredCount = await expireOutdatedOpportunities();
  const remindersSent = await createDeadlineReminders();
  let totalCreated = await syncBuiltInSources();

  const savedSources = await Source.find({ enabled: true }).lean();
  for (const src of savedSources) {
    try {
      const res = await importRssFeedUrl(src.officialUrl, { city: src.termsNotes || 'Not specified' });
      totalCreated += res.created;
      await Source.updateOne({ _id: src._id }, { $set: { lastCheckedAt: new Date() } });
    } catch (err) {
      console.warn(`[AutoSync] Source ${src.name} failed:`, err.message);
    }
  }

  console.log(
    `[AutoSync] Completed. Added: ${totalCreated}, Expired: ${expiredCount}, Reminders: ${remindersSent}`
  );
  return totalCreated;
}

export function startAutoSyncScheduler(intervalMs = 6 * 60 * 60 * 1000) {
  const startupTimer = setTimeout(() => {
    runAutoSync().catch((err) => console.error('[AutoSync] Initial run error:', err.message));
  }, 10000);
  startupTimer.unref?.();

  const interval = setInterval(() => {
    runAutoSync().catch((err) => console.error('[AutoSync] Scheduled run error:', err.message));
  }, intervalMs);
  interval.unref?.();
}
