import { env } from '../config/env.js';
import { Opportunity } from '../models/Opportunity.js';
import { classifyOpportunityText } from './rssSync.service.js';

const RAPIDAPI_EVENTS_HOST = 'real-time-events-search.p.rapidapi.com';

export async function syncRapidApiEvents({
  query = 'events in Jaipur',
  defaultCity = 'Jaipur',
  defaultState = 'Rajasthan',
  reviewerId,
} = {}) {
  const apiKey = process.env.RAPIDAPI_KEY || env.rapidApiKey;
  if (!apiKey) {
    throw new Error('RAPIDAPI_KEY is not configured in backend/.env');
  }

  const url = new URL(`https://${RAPIDAPI_EVENTS_HOST}/search-events`);
  url.searchParams.set('query', query);

  const response = await fetch(url.toString(), {
    headers: {
      'X-RapidAPI-Key': apiKey,
      'X-RapidAPI-Host': RAPIDAPI_EVENTS_HOST,
    },
  });

  if (!response.ok) {
    throw new Error(`RapidAPI Events returned HTTP ${response.status}`);
  }

  const payload = await response.json();
  const events = Array.isArray(payload?.data) ? payload.data.slice(0, 15) : [];

  let created = 0;
  let skipped = 0;

  for (const ev of events) {
    const title = String(ev.name || '').trim();
    const sourceUrl = String(ev.link || '').trim();
    const description = String(ev.description || title).trim().slice(0, 2000);
    if (!title || !sourceUrl || description.length < 10) {
      skipped += 1;
      continue;
    }

    const exists = await Opportunity.exists({ sourceUrl });
    if (exists) {
      skipped += 1;
      continue;
    }

    const venue = ev.venue || {};
    const city = String(venue.city || defaultCity || 'Not specified').trim();
    const state = String(venue.state || defaultState || '').trim() || undefined;
    const address = String(venue.full_address || '').trim() || undefined;
    const classified = classifyOpportunityText(`${title} ${description}`, 'events_experiences');

    await Opportunity.create({
      title,
      category: classified.category,
      subcategory: classified.subcategory,
      description,
      organizationName: String(venue.name || 'Verified Event Organizer').trim(),
      sourceUrl,
      officialApplyUrl: sourceUrl,
      city,
      state,
      address,
      mode: ev.is_virtual ? 'online' : 'offline',
      startDate: ev.start_time ? new Date(ev.start_time) : undefined,
      fees: { text: 'Not specified' },
      verificationStatus: 'approved',
      listingStatus: 'active',
      lastVerifiedAt: new Date(),
      ...(reviewerId ? { createdBy: reviewerId, reviewedBy: reviewerId } : {}),
    });
    created += 1;
  }

  return { created, skipped, fetched: events.length };
}

const JSEARCH_HOST = 'jsearch.p.rapidapi.com';

export async function syncJSearchJobs({
  query = 'jobs in Jaipur, India',
  country = 'in',
  defaultCity = 'Jaipur',
  defaultState = 'Rajasthan',
  reviewerId,
} = {}) {
  const apiKey = process.env.RAPIDAPI_KEY || env.rapidApiKey;
  if (!apiKey) {
    throw new Error('RAPIDAPI_KEY is not configured in backend/.env');
  }

  const url = new URL(`https://${JSEARCH_HOST}/search-v2`);
  url.searchParams.set('query', query);
  url.searchParams.set('page', '1');
  url.searchParams.set('num_pages', '1');
  url.searchParams.set('country', country);

  const response = await fetch(url.toString(), {
    headers: {
      'X-RapidAPI-Key': apiKey,
      'X-RapidAPI-Host': JSEARCH_HOST,
    },
  });

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(`JSearch returned HTTP ${response.status}: ${body.slice(0, 120)}`);
  }

  const payload = await response.json();
  const rawJobs = Array.isArray(payload?.data?.jobs)
    ? payload.data.jobs
    : Array.isArray(payload?.data)
      ? payload.data
      : [];
  const jobs = rawJobs.slice(0, 15);

  let created = 0;
  let skipped = 0;

  for (const job of jobs) {
    const title = String(job.job_title || '').trim();
    const sourceUrl = String(job.job_apply_link || job.job_google_link || '').trim();
    const organizationName = String(job.employer_name || '').trim();
    const description = String(job.job_description || title).trim().slice(0, 2000);

    if (!title || !sourceUrl || !organizationName || description.length < 10) {
      skipped += 1;
      continue;
    }

    const exists = await Opportunity.exists({ sourceUrl });
    if (exists) {
      skipped += 1;
      continue;
    }

    const isIntern =
      title.toLowerCase().includes('intern') ||
      String(job.job_employment_type || '').toLowerCase().includes('intern');

    let salaryText = 'Not specified';
    if (job.job_min_salary && job.job_max_salary) {
      salaryText = `${job.job_salary_currency || 'INR'} ${job.job_min_salary} - ${job.job_max_salary}`;
    } else if (job.job_min_salary) {
      salaryText = `${job.job_salary_currency || 'INR'} ${job.job_min_salary}`;
    }

    await Opportunity.create({
      title,
      category: isIntern ? 'internships_training' : 'jobs',
      subcategory: isIntern ? 'paid_internship' : (job.job_is_remote ? 'remote' : 'full_time'),
      description,
      organizationName,
      sourceUrl,
      officialApplyUrl: sourceUrl,
      city: String(job.job_city || defaultCity || 'Not specified').trim(),
      state: String(job.job_state || defaultState || '').trim() || undefined,
      mode: job.job_is_remote ? 'online' : 'offline',
      compensation: {
        type: salaryText !== 'Not specified' ? 'salary' : 'not_specified',
        text: salaryText,
      },
      fees: { isPaid: false, text: 'Free' },
      verificationStatus: 'approved',
      listingStatus: 'active',
      lastVerifiedAt: new Date(),
      ...(reviewerId ? { createdBy: reviewerId, reviewedBy: reviewerId } : {}),
    });
    created += 1;
  }

  return { created, skipped, fetched: jobs.length };
}
