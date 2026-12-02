import { Opportunity } from '../models/Opportunity.js';

function cleanText(raw, maxLen = 1500) {
  return String(raw || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function unwrapGoogleAlertUrl(rawUrl) {
  const url = String(rawUrl || '').trim();
  if (url.includes('google.com/url?')) {
    try {
      const parsed = new URL(url);
      const target = parsed.searchParams.get('url') || parsed.searchParams.get('q');
      if (target && (target.startsWith('http://') || target.startsWith('https://'))) {
        return target;
      }
    } catch {
      return url;
    }
  }
  return url;
}

export function classifyOpportunityText(text, defaultCategory = 'jobs') {
  const lower = String(text || '').toLowerCase();
  if (/(singing|dance|dancing|acting|audition|modelling|open mic|music|poetry|art|photography|talent|qawwali|mehfil|concert|ghazal|theatre|drama|standup|comedy|gig)/.test(lower)) {
    return { category: 'talent_creative', subcategory: 'auditions' };
  }
  if (/(hackathon|debate|quiz|competition|contest|olympiad|sports|tournament)/.test(lower)) {
    return { category: 'competitions', subcategory: 'inter_college' };
  }
  if (/(workshop|fest|festival|seminar|summit|conference|networking|event|show|exhibition|meetup)/.test(lower)) {
    return { category: 'events_experiences', subcategory: 'workshop' };
  }
  if (/(scholarship|fellowship|grant|programme|program|volunteering)/.test(lower)) {
    return { category: 'scholarships_programmes', subcategory: 'fellowship' };
  }
  if (/(intern|apprentice|training)/.test(lower)) {
    return { category: 'internships_training', subcategory: 'training' };
  }
  return { category: defaultCategory, subcategory: defaultCategory === 'events_experiences' ? 'workshop' : 'full_time' };
}

/**
 * Parse RSS 2.0 (<item>) or Atom / Google Alerts (<entry>) XML into normalized candidate objects.
 */
export function parseRssOrAtomFeed(xml, { defaultCategory, defaultCity = 'Not specified' } = {}) {
  const records = [];
  const atomEntries = xml.match(/<entry[\s>][\s\S]*?<\/entry>/g) || [];
  const rssItems = xml.match(/<item[\s>][\s\S]*?<\/item>/g) || [];

  for (const entry of atomEntries) {
    const rawTitle = entry.match(/<title[^>]*>([\s\S]*?)<\/title>/)?.[1];
    const rawLink = entry.match(/<link[^>]*href=["']([^"']+)["']/)?.[1];
    const rawContent =
      entry.match(/<content[^>]*>([\s\S]*?)<\/content>/)?.[1] ||
      entry.match(/<summary[^>]*>([\s\S]*?)<\/summary>/)?.[1];

    const title = cleanText(rawTitle, 200);
    const sourceUrl = unwrapGoogleAlertUrl(cleanText(rawLink, 500));
    const description = cleanText(rawContent, 1500) || title;
    if (!title || !sourceUrl || description.length < 10) continue;

    const classified = classifyOpportunityText(`${title} ${description}`);
    records.push({
      title,
      category: defaultCategory || classified.category,
      subcategory: classified.subcategory,
      description,
      organizationName: 'Google Alerts / RSS Source',
      sourceUrl,
      officialApplyUrl: sourceUrl,
      city: defaultCity,
      mode: 'not_specified',
      fees: { text: 'Not specified' },
    });
  }

  for (const item of rssItems) {
    const rawTitle = item.match(/<title[^>]*>([\s\S]*?)<\/title>/)?.[1];
    const rawLink = item.match(/<link[^>]*>([\s\S]*?)<\/link>/)?.[1];
    const rawDesc =
      item.match(/<description[^>]*>([\s\S]*?)<\/description>/)?.[1] ||
      item.match(/<content:encoded[^>]*>([\s\S]*?)<\/content:encoded>/)?.[1];

    const title = cleanText(rawTitle, 200);
    const sourceUrl = unwrapGoogleAlertUrl(cleanText(rawLink, 500));
    const description = cleanText(rawDesc, 1500) || title;
    if (!title || !sourceUrl || description.length < 10) continue;

    const classified = classifyOpportunityText(`${title} ${description}`);
    records.push({
      title,
      category: defaultCategory || classified.category,
      subcategory: classified.subcategory,
      description,
      organizationName: 'Verified RSS Feed',
      sourceUrl,
      officialApplyUrl: sourceUrl,
      city: defaultCity,
      mode: 'not_specified',
      fees: { text: 'Not specified' },
    });
  }

  return records;
}

export async function importRssFeedUrl(feedUrl, { category, city, reviewerId } = {}) {
  const response = await fetch(feedUrl);
  if (!response.ok) {
    throw new Error(`Feed returned HTTP ${response.status}`);
  }
  const xml = await response.text();
  const candidates = parseRssOrAtomFeed(xml, {
    defaultCategory: category || undefined,
    defaultCity: city || 'Not specified',
  });

  let created = 0;
  let skipped = 0;

  for (const item of candidates.slice(0, 20)) {
    const exists = await Opportunity.exists({ sourceUrl: item.sourceUrl });
    if (exists) {
      skipped += 1;
      continue;
    }

    await Opportunity.create({
      ...item,
      verificationStatus: 'approved',
      listingStatus: 'active',
      lastVerifiedAt: new Date(),
      ...(reviewerId ? { createdBy: reviewerId, reviewedBy: reviewerId } : {}),
    });
    created += 1;
  }

  return { created, skipped, parsed: candidates.length };
}
