import assert from 'node:assert/strict';
import test from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { buildPublicOpportunityFilter } from '../src/controllers/opportunity.controller.js';
import { User } from '../src/models/User.js';
import { parseRssOrAtomFeed } from '../src/services/rssSync.service.js';
import { signAccessToken } from '../src/utils/jwt.js';

test('GET /api/categories returns all 6 MAUKA categories', async () => {
  const app = createApp();
  const res = await request(app).get('/api/categories');

  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
  assert.equal(res.body.data.length, 6);
});

test('GET /api/locations includes Jaipur as default active city', async () => {
  const app = createApp();
  const res = await request(app).get('/api/locations');

  assert.equal(res.status, 200);
  const jaipur = res.body.data.find((loc) => loc.city === 'Jaipur');
  assert.ok(jaipur);
  assert.equal(jaipur.isDefault, true);
  assert.equal(jaipur.active, true);
});

test('POST /api/auth/register rejects invalid payload with 400', async () => {
  const app = createApp();
  const res = await request(app).post('/api/auth/register').send({
    name: 'A',
    email: 'not-an-email',
    password: '123',
  });

  assert.equal(res.status, 400);
  assert.equal(res.body.success, false);
});

test('Protected routes require authentication (401)', async () => {
  const app = createApp();
  const meRes = await request(app).get('/api/users/me');
  const adminRes = await request(app).get('/api/admin/metrics');

  assert.equal(meRes.status, 401);
  assert.equal(adminRes.status, 401);
});

test('Admin routes enforce admin role (403 for normal user)', async () => {
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_secret_for_unit_tests_only';
  const originalFindById = User.findById;
  User.findById = () => ({
    lean: async () => ({
      _id: '507f1f77bcf86cd799439011',
      name: 'Normal User',
      email: 'user@example.com',
      role: 'user',
      isActive: true,
    }),
  });

  try {
    const app = createApp();
    const token = signAccessToken({ sub: '507f1f77bcf86cd799439011', role: 'user' });
    const res = await request(app)
      .get('/api/admin/metrics')
      .set('Authorization', `Bearer ${token}`);

    assert.equal(res.status, 403);
    assert.equal(res.body.error.code, 'FORBIDDEN');
  } finally {
    User.findById = originalFindById;
  }
});

test('Admin opportunity creation rejects missing sourceUrl or apply route', async () => {
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_secret_for_unit_tests_only';
  const originalFindById = User.findById;
  User.findById = () => ({
    lean: async () => ({
      _id: '507f1f77bcf86cd799439012',
      name: 'Admin User',
      email: 'admin@example.com',
      role: 'admin',
      isActive: true,
    }),
  });

  try {
    const app = createApp();
    const token = signAccessToken({ sub: '507f1f77bcf86cd799439012', role: 'admin' });
    const res = await request(app)
      .post('/api/admin/opportunities')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Jaipur Youth Debate',
        category: 'competitions',
        description: 'Official university debate competition in Jaipur.',
        organizationName: 'University of Rajasthan',
      });

    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
  } finally {
    User.findById = originalFindById;
  }
});

test('buildPublicOpportunityFilter enforces approved + active + non-expired', () => {
  const now = new Date('2026-11-30T00:00:00Z');
  const filter = buildPublicOpportunityFilter({ city: 'Jaipur', category: 'competitions' }, now);

  assert.equal(filter.verificationStatus, 'approved');
  assert.equal(filter.listingStatus, 'active');
  assert.equal(filter.category, 'competitions');
  assert.ok(filter.city instanceof RegExp);
  assert.deepEqual(filter.$or[2], { deadline: { $gte: now } });
});

test('GET /api/locations/india returns all Indian states and cities', async () => {
  const app = createApp();
  const res = await request(app).get('/api/locations/india');

  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
  assert.ok(res.body.data.length >= 30);
  const rajasthan = res.body.data.find((s) => s.state === 'Rajasthan');
  assert.ok(rajasthan);
  assert.ok(rajasthan.cities.includes('Jaipur'));
});

test('buildPublicOpportunityFilter supports state-wide filtering', () => {
  const filter = buildPublicOpportunityFilter({ state: 'Rajasthan' });
  assert.ok(Array.isArray(filter.$and));
  assert.equal(filter.$and.length, 1);
});

test('parseRssOrAtomFeed parses Google Alerts Atom entries and classifies talent', () => {
  const sampleAtom = `
    <feed xmlns="http://www.w3.org/2005/Atom">
      <entry>
        <title>Jaipur Singing Competition 2026 Auditions Open</title>
        <link href="https://www.google.com/url?url=https://example.org/singing-jaipur" />
        <content>Open auditions for young singers in Jaipur this month.</content>
      </entry>
    </feed>
  `;
  const parsed = parseRssOrAtomFeed(sampleAtom, { defaultCity: 'Jaipur' });
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].category, 'talent_creative');
  assert.equal(parsed[0].sourceUrl, 'https://example.org/singing-jaipur');
  assert.equal(parsed[0].city, 'Jaipur');
});

test('POST /api/opportunities/submit validates required sourceUrl and apply route', async () => {
  const app = createApp();
  const res = await request(app).post('/api/opportunities/submit').send({
    title: 'Jaipur Dance Workshop',
    category: 'talent_creative',
    description: 'Open dance workshop for youth in Jaipur.',
    organizationName: 'Jaipur Dance Studio',
  });
  assert.equal(res.status, 400);
  assert.equal(res.body.success, false);
});

test('buildPublicOpportunityFilter supports closingSoon 7-day window', () => {
  const now = new Date('2026-12-03T00:00:00Z');
  const filter = buildPublicOpportunityFilter({ closingSoon: true }, now);
  assert.ok(Array.isArray(filter.$and));
  assert.ok(filter.$and[0].deadline.$gte);
  assert.ok(filter.$and[0].deadline.$lte);
});
