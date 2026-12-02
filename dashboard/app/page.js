'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import CreateDraftModal from '../components/CreateDraftModal';
import { adminApi } from '../lib/api';

const TOKEN_KEY = 'mauka_admin_token';

const CATEGORY_LABELS = {
  talent_creative: 'Talent & Creative',
  competitions: 'Competitions',
  jobs: 'Jobs',
  internships_training: 'Internships',
  events_experiences: 'Events & Workshops',
  scholarships_programmes: 'Scholarships',
};

export default function AdminDashboardPage() {
  const [mounted, setMounted] = useState(false);
  const [token, setToken] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [loading, setLoading] = useState(false);

  const [tab, setTab] = useState('queue');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [skillQuery, setSkillQuery] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [indiaLocations, setIndiaLocations] = useState([]);
  const [profileForm, setProfileForm] = useState({
    name: '',
    email: '',
    role: '',
    city: 'Jaipur',
    state: 'Rajasthan',
    educationLevel: '',
    gender: 'prefer_not_to_say',
    primaryGoal: 'everything',
    skillsText: '',
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [metrics, setMetrics] = useState(null);
  const [opportunities, setOpportunities] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [reports, setReports] = useState([]);
  const [error, setError] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [rssUrl, setRssUrl] = useState('');
  const [rssCity, setRssCity] = useState('Jaipur');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    setMounted(true);
    const saved = window.localStorage.getItem(TOKEN_KEY);
    if (saved) setToken(saved);
  }, []);

  const loadDashboard = useCallback(async (activeToken, filters = {}) => {
    if (!activeToken) return;
    setLoading(true);
    setError('');
    try {
      const [mRes, oRes, lRes, rRes, locRes, meRes] = await Promise.all([
        adminApi.getMetrics(activeToken),
        adminApi.listOpportunities(activeToken, filters),
        adminApi.listAuditLogs(activeToken),
        adminApi.listReports(activeToken),
        adminApi.getIndiaLocations(),
        adminApi.getMe(activeToken),
      ]);
      setMetrics(mRes.data);
      setOpportunities(oRes.data);
      setAuditLogs(lRes.data);
      setReports(rRes.data);
      setIndiaLocations(locRes.data || []);
      const u = meRes.data?.user || {};
      const p = meRes.data?.preferences || {};
      const mergedSkills = Array.from(new Set([...(p.interests || []), ...(p.skills || [])]));
      setProfileForm({
        name: u.name || '',
        email: u.email || '',
        role: u.role || 'admin',
        city: u.city || 'Jaipur',
        state: u.state || 'Rajasthan',
        educationLevel: u.educationLevel || '',
        gender: u.gender || 'prefer_not_to_say',
        primaryGoal: p.primaryGoal || 'everything',
        skillsText: mergedSkills.join(', '),
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const currentFilters = useCallback(
    () => ({
      verificationStatus: statusFilter,
      category: categoryFilter,
      q: skillQuery,
      state: stateFilter,
      city: cityFilter,
    }),
    [statusFilter, categoryFilter, skillQuery, stateFilter, cityFilter]
  );

  useEffect(() => {
    if (token) {
      loadDashboard(token, currentFilters());
    }
  }, [token, currentFilters, loadDashboard]);

  async function handleLogin(e) {
    e.preventDefault();
    setAuthError('');
    setLoading(true);
    try {
      const res = await adminApi.login(email, password);
      if (res.data.user.role !== 'admin') {
        throw new Error('Admin role required to access this dashboard.');
      }
      window.localStorage.setItem(TOKEN_KEY, res.data.token);
      setToken(res.data.token);
    } catch (err) {
      setAuthError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleLogout() {
    window.localStorage.removeItem(TOKEN_KEY);
    setToken('');
    setMetrics(null);
    setOpportunities([]);
  }

  async function handleAction(action, id) {
    setError('');
    setNotice('');
    try {
      if (action === 'approve') await adminApi.approve(token, id, 'Verified against source');
      if (action === 'reject') await adminApi.reject(token, id, 'Rejected during admin review');
      if (action === 'expire') await adminApi.expire(token, id, 'Marked expired');
      await loadDashboard(token, currentFilters());
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSyncPublicJobs() {
    setError('');
    setNotice('');
    setSyncing(true);
    const targetCity = cityFilter || stateFilter || 'Jaipur';
    try {
      const [remRes, jsRes] = await Promise.all([
        adminApi.syncPublicJobs(token),
        adminApi.syncCityJobs(token, { city: targetCity, state: stateFilter }),
      ]);
      const totalNew = (remRes.data.created || 0) + (jsRes.data.created || 0);
      setNotice(`Synced ${totalNew} real job listings (including ${targetCity} jobs).`);
      await loadDashboard(token, currentFilters());
    } catch (err) {
      setError(err.message);
    } finally {
      setSyncing(false);
    }
  }

  async function handleSyncEvents() {
    setError('');
    setNotice('');
    setSyncing(true);
    const targetLocation = cityFilter || stateFilter || 'Jaipur';
    try {
      const res = await adminApi.syncEvents(token, {
        query: `events in ${targetLocation}`,
        city: cityFilter || targetLocation,
      });
      setNotice(`Synced ${res.data.created} real events in ${targetLocation} (${res.data.skipped} skipped).`);
      await loadDashboard(token, currentFilters());
    } catch (err) {
      setError(err.message);
    } finally {
      setSyncing(false);
    }
  }

  async function handleApproveAll() {
    setError('');
    setNotice('');
    try {
      const res = await adminApi.approveAllPending(token);
      setNotice(`Approved and published ${res.data.approvedCount} pending listings.`);
      await loadDashboard(token, currentFilters());
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSaveProfile(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    setSavingProfile(true);
    try {
      const skills = profileForm.skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      await adminApi.updateMe(token, {
        name: profileForm.name,
        city: profileForm.city,
        state: profileForm.state,
        gender: profileForm.gender,
        ...(profileForm.educationLevel ? { educationLevel: profileForm.educationLevel } : {}),
      });
      await adminApi.saveOnboarding(token, {
        primaryGoal: profileForm.primaryGoal,
        city: profileForm.city,
        gender: profileForm.gender,
        ...(profileForm.educationLevel ? { educationLevel: profileForm.educationLevel } : {}),
        interests: skills,
        skills,
        preferredCities: [profileForm.city],
      });
      setNotice('Profile & preferences saved!');
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleSyncRss(e) {
    e.preventDefault();
    if (!rssUrl.trim()) return;
    setError('');
    setNotice('');
    setSyncing(true);
    try {
      const res = await adminApi.syncRssFeed(token, {
        feedUrl: rssUrl.trim(),
        city: rssCity.trim() || 'Not specified',
      });
      setNotice(`Imported ${res.data.created} listings from RSS/Google Alert (${res.data.skipped} skipped).`);
      setRssUrl('');
      await loadDashboard(token, currentFilters());
    } catch (err) {
      setError(err.message);
    } finally {
      setSyncing(false);
    }
  }

  if (!mounted) return null;

  if (!token) {
    return (
      <main style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
        <div className="card" style={{ width: '100%', maxWidth: 420, padding: 28, boxShadow: 'var(--shadow-md)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
            <img src="/mauka-logo.png" alt="MAUKA logo" width={48} height={48} style={{ borderRadius: 12 }} />
            <div>
              <h1 style={{ margin: 0, fontSize: 22 }}>MAUKA Admin</h1>
              <div style={{ color: 'var(--muted)', fontSize: 12 }}>Verified Opportunity Intelligence</div>
            </div>
          </div>
          <p style={{ marginTop: 0, marginBottom: 18, color: 'var(--muted)', fontSize: 13.5 }}>
            Sign in with your admin account to manage opportunities, locations, and reports.
          </p>
          {authError && (
            <div style={{ background: '#fee2e2', color: '#991b1b', padding: 10, borderRadius: 8, marginBottom: 12, fontSize: 13 }}>
              {authError}
            </div>
          )}
          <form className="form-grid" onSubmit={handleLogin} suppressHydrationWarning>
            <input
              className="input"
              type="email"
              placeholder="Admin email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <input
              className="input"
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button className="btn btn-primary" style={{ padding: '11px 14px' }} type="submit" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign In to Dashboard'}
            </button>
          </form>
          <div style={{ marginTop: 14, textAlign: 'center', fontSize: 13 }}>
            <Link href="/submit" style={{ color: 'var(--primary)', fontWeight: 600, textDecoration: 'none' }}>
              Organizer? Submit an Opportunity →
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const pageTitle = {
    queue: 'Opportunities & Verification',
    reports: 'User Reports',
    audit: 'Verification Audit Log',
    profile: 'Profile & Preferences',
  }[tab];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <img src="/mauka-logo.png" alt="MAUKA logo" width={38} height={38} style={{ borderRadius: 10 }} />
          <div>
            <div style={{ fontWeight: 700, fontSize: 17, letterSpacing: 0.4 }}>MAUKA</div>
            <div style={{ fontSize: 11, color: '#94a3b8' }}>Admin Console</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <button className={`nav-item ${tab === 'queue' ? 'active' : ''}`} onClick={() => setTab('queue')}>
            <span>Opportunities</span>
            <span className="nav-count">{opportunities.length}</span>
          </button>
          <button className={`nav-item ${tab === 'reports' ? 'active' : ''}`} onClick={() => setTab('reports')}>
            <span>User Reports</span>
            <span className="nav-count">{reports.length}</span>
          </button>
          <button className={`nav-item ${tab === 'audit' ? 'active' : ''}`} onClick={() => setTab('audit')}>
            <span>Audit Log</span>
            <span className="nav-count">{auditLogs.length}</span>
          </button>
          <button className={`nav-item ${tab === 'profile' ? 'active' : ''}`} onClick={() => setTab('profile')}>
            <span>Profile</span>
          </button>
        </nav>

        <div style={{ marginTop: 'auto', paddingTop: 18, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
          <div style={{ fontSize: 13, fontWeight: 600 }}>{profileForm.name || 'Admin'}</div>
          <div style={{ fontSize: 11.5, color: '#94a3b8', marginBottom: 10 }}>{profileForm.email}</div>
          <button
            className="btn"
            style={{ width: '100%', background: 'rgba(255,255,255,0.08)', color: '#fff', borderColor: 'rgba(255,255,255,0.14)' }}
            onClick={handleLogout}
          >
            Logout
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div>
            <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>{pageTitle}</h1>
            <div style={{ color: 'var(--muted)', fontSize: 13, marginTop: 2 }}>
              All-India opportunity discovery & source verification
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {metrics?.pendingReview > 0 && (
              <button className="btn btn-success" onClick={handleApproveAll}>
                Approve All ({metrics.pendingReview})
              </button>
            )}
            <button className="btn" onClick={handleSyncEvents} disabled={syncing}>
              {syncing ? 'Syncing...' : `Fetch Events (${cityFilter || stateFilter || 'Jaipur'})`}
            </button>
            <button className="btn" onClick={handleSyncPublicJobs} disabled={syncing}>
              {syncing ? 'Fetching...' : 'Fetch Public Jobs'}
            </button>
            <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Create Listing</button>
          </div>
        </header>

        <main className="content">
          {notice && (
            <div style={{ background: '#dcfce7', color: '#166534', padding: '12px 16px', borderRadius: 10, marginBottom: 16, fontSize: 13.5, fontWeight: 500 }}>
              {notice}
            </div>
          )}
          {error && (
            <div style={{ background: '#fee2e2', color: '#991b1b', padding: '12px 16px', borderRadius: 10, marginBottom: 16, fontSize: 13.5, fontWeight: 500 }}>
              {error}
            </div>
          )}

          {metrics && (
            <section className="grid-4" style={{ marginBottom: 20 }}>
              <div className="metric-card success">
                <div className="metric-label">Active Listings</div>
                <div className="metric-value">{metrics.activeListings}</div>
              </div>
              <div className="metric-card warning">
                <div className="metric-label">Pending Review</div>
                <div className="metric-value">{metrics.pendingReview}</div>
              </div>
              <div className="metric-card danger">
                <div className="metric-label">Expired Listings</div>
                <div className="metric-value">{metrics.expiredListings}</div>
              </div>
              <div className="metric-card">
                <div className="metric-label">Open Reports</div>
                <div className="metric-value">{metrics.openReports}</div>
              </div>
            </section>
          )}

          {tab === 'queue' && (
            <>
              <section className="card" style={{ marginBottom: 16, padding: 14 }}>
                <form onSubmit={handleSyncRss} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }} suppressHydrationWarning>
                  <input
                    className="input"
                    style={{ flex: '2 1 280px' }}
                    type="url"
                    placeholder="Auto-sync any Google Alerts RSS or Official RSS Feed URL (https://...)"
                    value={rssUrl}
                    onChange={(e) => setRssUrl(e.target.value)}
                    required
                  />
                  <input
                    className="input"
                    style={{ flex: '1 1 130px' }}
                    placeholder="City (e.g. Jaipur)"
                    value={rssCity}
                    onChange={(e) => setRssCity(e.target.value)}
                  />
                  <button className="btn btn-primary" type="submit" disabled={syncing}>
                    {syncing ? 'Importing...' : 'Import & Auto-Sync RSS'}
                  </button>
                </form>
              </section>

              <section className="card" style={{ padding: 18 }}>
                <div className="filter-bar">
                  <input
                    className="input"
                    style={{ flex: '1 1 200px' }}
                    placeholder="Search skill, hobby, keyword..."
                    value={skillQuery}
                    onChange={(e) => setSkillQuery(e.target.value)}
                  />
                  <select
                    className="select"
                    style={{ flex: '1 1 180px' }}
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                  >
                    <option value="">All Needs / Categories</option>
                    <option value="talent_creative">Talent & Creative</option>
                    <option value="competitions">Competitions & Hackathons</option>
                    <option value="jobs">Jobs</option>
                    <option value="internships_training">Internships & Training</option>
                    <option value="events_experiences">Events & Workshops</option>
                    <option value="scholarships_programmes">Scholarships & Programmes</option>
                  </select>
                  <select
                    className="select"
                    style={{ flex: '1 1 160px' }}
                    value={stateFilter}
                    onChange={(e) => {
                      setStateFilter(e.target.value);
                      setCityFilter('');
                    }}
                  >
                    <option value="">All India (States)</option>
                    {indiaLocations.map((s) => (
                      <option key={s.state} value={s.state}>{s.state}</option>
                    ))}
                  </select>
                  <select
                    className="select"
                    style={{ flex: '1 1 150px' }}
                    value={cityFilter}
                    onChange={(e) => setCityFilter(e.target.value)}
                  >
                    <option value="">{stateFilter ? `All in ${stateFilter}` : 'All Cities'}</option>
                    {(stateFilter
                      ? indiaLocations.find((s) => s.state === stateFilter)?.cities || []
                      : ['Jaipur', 'New Delhi', 'Delhi NCR', 'Mumbai', 'Bengaluru', 'Hyderabad', 'Pune', 'Kota', 'Udaipur']
                    ).map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <select
                    className="select"
                    style={{ flex: '0 1 140px' }}
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <option value="">All States</option>
                    <option value="pending">Pending</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                    <option value="needs_recheck">Needs Recheck</option>
                  </select>
                  {(skillQuery || categoryFilter || stateFilter || cityFilter || statusFilter) && (
                    <button
                      className="btn"
                      type="button"
                      onClick={() => {
                        setSkillQuery('');
                        setCategoryFilter('');
                        setStateFilter('');
                        setCityFilter('');
                        setStatusFilter('');
                      }}
                    >
                      Reset
                    </button>
                  )}
                </div>

                {loading ? (
                  <p style={{ color: 'var(--muted)' }}>Loading opportunities...</p>
                ) : opportunities.length === 0 ? (
                  <p style={{ color: 'var(--muted)' }}>No opportunities found for these filters.</p>
                ) : (
                  <div style={{ overflowX: 'auto' }}>
                    <table>
                      <thead>
                        <tr>
                          <th>Title & Organizer</th>
                          <th>Location & Category</th>
                          <th>Links</th>
                          <th>Status</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {opportunities.map((item) => (
                          <tr key={item._id}>
                            <td>
                              <div style={{ fontWeight: 600, color: 'var(--text)' }}>{item.title}</div>
                              <div style={{ color: 'var(--muted)', fontSize: 12.5, marginTop: 2 }}>{item.organizationName}</div>
                            </td>
                            <td>
                              <div style={{ fontWeight: 500 }}>{item.city || 'Not specified'}</div>
                              <span className="cat-pill">{CATEGORY_LABELS[item.category] || item.category}</span>
                            </td>
                            <td>
                              <a className="link-pill" href={item.sourceUrl} target="_blank" rel="noreferrer">Source ↗</a>
                              {item.officialApplyUrl && (
                                <a className="link-pill" href={item.officialApplyUrl} target="_blank" rel="noreferrer">Apply ↗</a>
                              )}
                            </td>
                            <td>
                              <span className={`badge badge-${item.verificationStatus}`}>{item.verificationStatus}</span>{' '}
                              <span className={`badge badge-${item.listingStatus}`}>{item.listingStatus}</span>
                            </td>
                            <td>
                              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                {item.verificationStatus !== 'approved' && (
                                  <button className="btn btn-sm btn-success" onClick={() => handleAction('approve', item._id)}>
                                    Approve
                                  </button>
                                )}
                                {item.verificationStatus !== 'rejected' && (
                                  <button className="btn btn-sm btn-danger" onClick={() => handleAction('reject', item._id)}>
                                    Reject
                                  </button>
                                )}
                                {item.listingStatus === 'active' && (
                                  <button className="btn btn-sm" onClick={() => handleAction('expire', item._id)}>
                                    Expire
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}

          {tab === 'reports' && (
            <section className="card">
              <h2 style={{ marginTop: 0, fontSize: 18 }}>User Reports</h2>
              {reports.length === 0 ? (
                <p style={{ color: 'var(--muted)' }}>No reports submitted yet.</p>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>Opportunity</th>
                      <th>Reason</th>
                      <th>Notes</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reports.map((r) => (
                      <tr key={r._id}>
                        <td>{r.opportunity?.title || 'Unknown'}</td>
                        <td>{r.reason}</td>
                        <td>{r.notes || '—'}</td>
                        <td><span className={`badge badge-${r.reviewStatus}`}>{r.reviewStatus}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>
          )}

          {tab === 'audit' && (
            <section className="card">
              <h2 style={{ marginTop: 0, fontSize: 18 }}>Verification Audit Log</h2>
              {auditLogs.length === 0 ? (
                <p style={{ color: 'var(--muted)' }}>No audit entries yet.</p>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>Time</th>
                      <th>Action</th>
                      <th>Opportunity</th>
                      <th>Reviewer</th>
                      <th>Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditLogs.map((log) => (
                      <tr key={log._id}>
                        <td>{new Date(log.timestamp).toLocaleString()}</td>
                        <td><span className="cat-pill">{log.action}</span></td>
                        <td>{log.opportunity?.title || '—'}</td>
                        <td>{log.reviewer?.name || log.reviewer?.email || '—'}</td>
                        <td>{log.notes || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>
          )}

          {tab === 'profile' && (
            <section className="card" style={{ maxWidth: 620 }}>
              <h2 style={{ marginTop: 0, fontSize: 18 }}>Profile & Preferences</h2>
              <p style={{ color: 'var(--muted)', fontSize: 13, marginTop: 0 }}>
                Signed in as <strong>{profileForm.email}</strong> ({profileForm.role})
              </p>
              <form className="form-grid" onSubmit={handleSaveProfile} suppressHydrationWarning>
                <input
                  className="input"
                  placeholder="Full Name"
                  value={profileForm.name}
                  onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                  required
                />
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <input
                    className="input"
                    placeholder="City (e.g. Jaipur)"
                    value={profileForm.city}
                    onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                  />
                  <input
                    className="input"
                    placeholder="State (e.g. Rajasthan)"
                    value={profileForm.state}
                    onChange={(e) => setProfileForm({ ...profileForm, state: e.target.value })}
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <select
                    className="select"
                    value={profileForm.primaryGoal}
                    onChange={(e) => setProfileForm({ ...profileForm, primaryGoal: e.target.value })}
                  >
                    <option value="everything">Goal: Everything</option>
                    <option value="talent">Goal: Talent & Hobbies</option>
                    <option value="jobs">Goal: Jobs & Career</option>
                    <option value="student">Goal: Student Opportunities</option>
                  </select>
                  <select
                    className="select"
                    value={profileForm.gender}
                    onChange={(e) => setProfileForm({ ...profileForm, gender: e.target.value })}
                  >
                    <option value="prefer_not_to_say">Gender: Prefer not to say</option>
                    <option value="female">Female</option>
                    <option value="male">Male</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <input
                  className="input"
                  placeholder="Education / Qualification (optional)"
                  value={profileForm.educationLevel}
                  onChange={(e) => setProfileForm({ ...profileForm, educationLevel: e.target.value })}
                />
                <input
                  className="input"
                  placeholder="Skills & Interests (comma separated, e.g. Singing, Dance, Coding)"
                  value={profileForm.skillsText}
                  onChange={(e) => setProfileForm({ ...profileForm, skillsText: e.target.value })}
                />
                <button className="btn btn-primary" type="submit" disabled={savingProfile}>
                  {savingProfile ? 'Saving...' : 'Save Profile'}
                </button>
              </form>
            </section>
          )}
        </main>
      </div>

      {showCreate && (
        <CreateDraftModal
          token={token}
          onClose={() => setShowCreate(false)}
          onCreated={() => loadDashboard(token, currentFilters())}
        />
      )}
    </div>
  );
}
