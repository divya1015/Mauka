const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:5000/api';

async function request(path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok || payload.success === false) {
    const message = payload?.error?.message || `Request failed (${res.status})`;
    throw new Error(message);
  }
  return payload;
}

export const adminApi = {
  login: (email, password) =>
    request('/auth/login', { method: 'POST', body: { email, password } }),

  register: (data) =>
    request('/auth/register', { method: 'POST', body: data }),

  getMe: (token) => request('/users/me', { token }),

  updateMe: (token, data) =>
    request('/users/me', { method: 'PATCH', body: data, token }),

  saveOnboarding: (token, data) =>
    request('/users/onboarding', { method: 'POST', body: data, token }),

  getMetrics: (token) => request('/admin/metrics', { token }),

  getIndiaLocations: () => request('/locations/india'),

  listOpportunities: (token, params = {}) => {
    const query = new URLSearchParams();
    if (params.verificationStatus) query.set('verificationStatus', params.verificationStatus);
    if (params.listingStatus) query.set('listingStatus', params.listingStatus);
    if (params.category) query.set('category', params.category);
    if (params.state) query.set('state', params.state);
    if (params.city) query.set('city', params.city);
    if (params.q) query.set('q', params.q);
    if (params.page) query.set('page', String(params.page));
    const qs = query.toString();
    return request(`/admin/opportunities${qs ? `?${qs}` : ''}`, { token });
  },

  createDraft: (token, data) =>
    request('/admin/opportunities', { method: 'POST', body: data, token }),

  updateOpportunity: (token, id, data) =>
    request(`/admin/opportunities/${id}`, { method: 'PATCH', body: data, token }),

  deleteOpportunity: (token, id) =>
    request(`/admin/opportunities/${id}`, { method: 'DELETE', token }),

  syncPublicJobs: (token) =>
    request('/admin/sync/remotive', { method: 'POST', token }),

  syncRssFeed: (token, { feedUrl, city, category }) =>
    request('/admin/sync/rss', { method: 'POST', body: { feedUrl, city, category }, token }),

  syncEvents: (token, { query, city } = {}) =>
    request('/admin/sync/events', { method: 'POST', body: { query, city }, token }),

  syncCityJobs: (token, { city, state } = {}) =>
    request('/admin/sync/jsearch', { method: 'POST', body: { city, state }, token }),

  approveAllPending: (token) =>
    request('/admin/opportunities/approve-all', { method: 'POST', token }),

  approve: (token, id, notes) =>
    request(`/admin/opportunities/${id}/approve`, { method: 'POST', body: { notes }, token }),

  reject: (token, id, notes) =>
    request(`/admin/opportunities/${id}/reject`, { method: 'POST', body: { notes }, token }),

  expire: (token, id, notes) =>
    request(`/admin/opportunities/${id}/expire`, { method: 'POST', body: { notes }, token }),

  listAuditLogs: (token) => request('/admin/audit-logs', { token }),

  listReports: (token) => request('/admin/reports', { token }),

  listUsers: (token) => request('/admin/users', { token }),

  listSources: (token) => request('/admin/sources', { token }),

  toggleSource: (token, id, enabled) =>
    request(`/admin/sources/${id}`, { method: 'PATCH', body: { enabled }, token }),

  deleteSource: (token, id) =>
    request(`/admin/sources/${id}`, { method: 'DELETE', token }),

  updateUserRole: (token, id, role) =>
    request(`/admin/users/${id}/role`, { method: 'PATCH', body: { role }, token }),

  deleteMyAccount: (token) =>
    request('/users/me', { method: 'DELETE', token }),

  submitPublicOpportunity: (data) =>
    request('/opportunities/submit', { method: 'POST', body: data }),

  listPublicOpportunities: (params = {}) => {
    const query = new URLSearchParams();
    if (params.q) query.set('q', params.q);
    if (params.category) query.set('category', params.category);
    if (params.state) query.set('state', params.state);
    if (params.city) query.set('city', params.city);
    if (params.closingSoon) query.set('closingSoon', 'true');
    const qs = query.toString();
    return request(`/opportunities${qs ? `?${qs}` : ''}`);
  },
};
