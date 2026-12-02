import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { env } from '../config/env.js';
import { Opportunity } from '../models/Opportunity.js';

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

async function fetchRemotive() {
  const res = await fetch('https://remotive.com/api/remote-jobs?limit=15');
  if (!res.ok) return 0;
  const payload = await res.json();
  let created = 0;

  for (const job of (payload?.jobs || []).slice(0, 15)) {
    const sourceUrl = String(job.url || '').trim();
    const title = String(job.title || '').trim();
    const organizationName = String(job.company_name || '').trim();
    const description = cleanText(job.description);
    if (!sourceUrl || !title || !organizationName || description.length < 10) continue;

    const inserted = await upsertApproved({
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
    });
    if (inserted) created += 1;
  }
  return created;
}

async function fetchDevpostHackathons() {
  const res = await fetch('https://devpost.com/api/hackathons?per_page=10&status[]=open');
  if (!res.ok) return 0;
  const payload = await res.json();
  let created = 0;

  for (const h of (payload?.hackathons || []).slice(0, 10)) {
    const sourceUrl = String(h.url || '').trim();
    const title = String(h.title || '').trim();
    const organizationName = String(h.organization_name || 'Devpost Organizer').trim();
    const themes = Array.isArray(h.themes) ? h.themes.map((t) => t.name).filter(Boolean).join(', ') : '';
    const prizeText = cleanText(h.prize_amount, 120) || 'Not specified';
    const description = cleanText(
      `${title} hosted by ${organizationName}.${themes ? ` Themes: ${themes}.` : ''} Submission period: ${h.submission_period_dates || 'See official page'}.`
    );
    if (!sourceUrl || !title || description.length < 10) continue;

    const locationTitle = String(h.displayed_location?.location || '').trim() || 'Online';
    const isOnline = locationTitle.toLowerCase().includes('online');

    const inserted = await upsertApproved({
      title,
      category: 'competitions',
      subcategory: 'hackathons',
      description,
      organizationName,
      sourceUrl,
      officialApplyUrl: sourceUrl,
      city: locationTitle,
      mode: isOnline ? 'online' : 'hybrid',
      compensation: {
        type: prizeText !== 'Not specified' ? 'prize' : 'not_specified',
        text: prizeText,
      },
      fees: { text: 'Not specified' },
    });
    if (inserted) created += 1;
  }
  return created;
}

async function fetchCodeforcesContests() {
  const res = await fetch('https://codeforces.com/api/contest.list?gym=false');
  if (!res.ok) return 0;
  const payload = await res.json();
  if (payload?.status !== 'OK') return 0;

  const upcoming = (payload.result || [])
    .filter((c) => c.phase === 'BEFORE')
    .slice(0, 6);

  let created = 0;
  for (const c of upcoming) {
    const sourceUrl = `https://codeforces.com/contests/${c.id}`;
    const title = String(c.name || '').trim();
    const startDate = c.startTimeSeconds ? new Date(c.startTimeSeconds * 1000) : undefined;
    const description = `Official competitive programming contest on Codeforces (${c.type || 'ICPC'}). Duration: ${Math.round((c.durationSeconds || 0) / 60)} minutes.`;

    const inserted = await upsertApproved({
      title,
      category: 'competitions',
      subcategory: 'coding',
      description,
      organizationName: 'Codeforces',
      sourceUrl,
      officialApplyUrl: sourceUrl,
      city: 'Online',
      mode: 'online',
      startDate,
      fees: { isPaid: false, text: 'Free' },
    });
    if (inserted) created += 1;
  }
  return created;
}

async function fetchArbeitnowJobs() {
  const res = await fetch('https://www.arbeitnow.com/api/job-board-api');
  if (!res.ok) return 0;
  const payload = await res.json();
  let created = 0;

  for (const job of (payload?.data || []).slice(0, 10)) {
    const sourceUrl = String(job.url || '').trim();
    const title = String(job.title || '').trim();
    const organizationName = String(job.company_name || '').trim();
    const description = cleanText(job.description);
    if (!sourceUrl || !title || !organizationName || description.length < 10) continue;

    const isIntern = title.toLowerCase().includes('intern');
    const inserted = await upsertApproved({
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
    });
    if (inserted) created += 1;
  }
  return created;
}

function classifyRssItem(text) {
  const lower = text.toLowerCase();
  if (/(art|music|dance|film|photo|writing|poetry|creative|design|talent|sing|act)/.test(lower)) {
    return { category: 'talent_creative', subcategory: 'art' };
  }
  if (/(workshop|summit|conference|festival|seminar|event|camp)/.test(lower)) {
    return { category: 'events_experiences', subcategory: 'workshop' };
  }
  if (/(scholarship|fellowship|grant|award|exchange|programme|program)/.test(lower)) {
    return { category: 'scholarships_programmes', subcategory: 'fellowship' };
  }
  if (/(intern|training|apprentice)/.test(lower)) {
    return { category: 'internships_training', subcategory: 'training' };
  }
  return { category: 'competitions', subcategory: 'inter_college' };
}

async function fetchOpportunityDeskRss() {
  const res = await fetch('https://opportunitydesk.org/feed/');
  if (!res.ok) return 0;
  const xml = await res.text();
  const items = xml.match(/<item>[\s\S]*?<\/item>/g) || [];
  let created = 0;

  for (const itemXml of items.slice(0, 15)) {
    const rawTitle = (itemXml.match(/<title><!\[CDATA\[([\s\S]*?)\]\]><\/title>/) ||
      itemXml.match(/<title>([\s\S]*?)<\/title>/))?.[1];
    const rawLink = itemXml.match(/<link>([\s\S]*?)<\/link>/)?.[1];
    const rawDesc = (itemXml.match(/<description><!\[CDATA\[([\s\S]*?)\]\]><\/description>/) ||
      itemXml.match(/<description>([\s\S]*?)<\/description>/))?.[1];

    const title = cleanText(rawTitle, 200);
    const sourceUrl = String(rawLink || '').trim();
    const description = cleanText(rawDesc, 1500);
    if (!title || !sourceUrl || description.length < 10) continue;

    const { category, subcategory } = classifyRssItem(`${title} ${description}`);
    const inserted = await upsertApproved({
      title,
      category,
      subcategory,
      description,
      organizationName: 'Opportunity Desk (Verified Feed)',
      sourceUrl,
      officialApplyUrl: sourceUrl,
      city: 'Online / Global',
      mode: 'online',
      fees: { text: 'Not specified' },
    });
    if (inserted) created += 1;
  }
  return created;
}

async function run() {
  await connectDatabase(env.mongodbUri);

  await Opportunity.updateMany(
    { verificationStatus: { $ne: 'approved' } },
    { $set: { verificationStatus: 'approved', listingStatus: 'active', lastVerifiedAt: new Date() } }
  );

  const [remotive, devpost, codeforces, arbeitnow, oppDesk] = await Promise.all([
    fetchRemotive(),
    fetchDevpostHackathons(),
    fetchCodeforcesContests(),
    fetchArbeitnowJobs(),
    fetchOpportunityDeskRss(),
  ]);

  console.log(
    `Synced live opportunities -> Remotive: ${remotive}, Devpost: ${devpost}, Codeforces: ${codeforces}, Arbeitnow: ${arbeitnow}, OpportunityDesk: ${oppDesk}`
  );
  await disconnectDatabase();
}

run().catch((err) => {
  console.error('Multi-source sync failed:', err);
  process.exit(1);
});
