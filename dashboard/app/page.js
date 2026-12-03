'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import CreateDraftModal from '../components/CreateDraftModal';
import { adminApi } from '../lib/api';

const TOKEN_KEY = 'mauka_admin_token';

const SUGGESTED_SKILLS = [
  'Singing',
  'Dance',
  'Acting',
  'Photography',
  'Writing',
  'Debate',
  'Coding',
  'Hackathons',
  'Sports',
  'Internships',
  'Jobs',
  'Scholarships',
];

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
  const [authMode, setAuthMode] = useState('login');
  const [signupName, setSignupName] = useState('');
  const [signupCity, setSignupCity] = useState('Jaipur');
  const [signupState, setSignupState] = useState('Rajasthan');
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authNotice, setAuthNotice] = useState('');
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
  const [oppPagination, setOppPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [auditLogs, setAuditLogs] = useState([]);
  const [reports, setReports] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [sourcesList, setSourcesList] = useState([]);
  const [notifyNew, setNotifyNew] = useState(true);
  const [notifyDeadline, setNotifyDeadline] = useState(true);
  const [error, setError] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [editingOpportunity, setEditingOpportunity] = useState(null);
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
      const [mRes, oRes, lRes, rRes, locRes, meRes, usersRes, sourcesRes] = await Promise.all([
        adminApi.getMetrics(activeToken),
        adminApi.listOpportunities(activeToken, filters),
        adminApi.listAuditLogs(activeToken),
        adminApi.listReports(activeToken),
        adminApi.getIndiaLocations(),
        adminApi.getMe(activeToken),
        adminApi.listUsers(activeToken),
        adminApi.listSources(activeToken),
      ]);
      setMetrics(mRes.data);
      setOpportunities(oRes.data);
      setOppPagination(oRes.pagination || { page: 1, total: oRes.data?.length || 0, totalPages: 1 });
      setAuditLogs(lRes.data);
      setReports(rRes.data);
      setIndiaLocations(locRes.data || []);
      setUsersList(usersRes.data || []);
      setSourcesList(sourcesRes.data || []);
      const u = meRes.data?.user || {};
      const p = meRes.data?.preferences || {};
      setNotifyNew(p.notificationSettings?.newOpportunities ?? true);
      setNotifyDeadline(p.notificationSettings?.deadlineReminders ?? true);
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
      page,
    }),
    [statusFilter, categoryFilter, skillQuery, stateFilter, cityFilter, page]
  );

  useEffect(() => {
    if (token) {
      loadDashboard(token, currentFilters());
    }
  }, [token, currentFilters, loadDashboard]);

  async function handleLogin(e) {
    e.preventDefault();
    setAuthError('');
    setAuthNotice('');
    setLoading(true);
    try {
      const res = await adminApi.login(email, password);
      if (res.data.user.role !== 'admin') {
        throw new Error('Admin role required to access this console. Use Discover or Submit pages for standard accounts.');
      }
      window.localStorage.setItem(TOKEN_KEY, res.data.token);
      setToken(res.data.token);
    } catch (err) {
      setAuthError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSignup(e) {
    e.preventDefault();
    setAuthError('');
    setAuthNotice('');
    if (password.length < 8) {
      setAuthError('Password must be at least 8 characters.');
      return;
    }
    setLoading(true);
    try {
      const res = await adminApi.register({
        name: signupName.trim(),
        email: email.trim(),
        password,
        city: signupCity.trim() || 'Jaipur',
        state: signupState.trim() || 'Rajasthan',
      });
      if (res.data.user.role === 'admin') {
        window.localStorage.setItem(TOKEN_KEY, res.data.token);
        setToken(res.data.token);
      } else {
        setAuthNotice(
          `Account created for ${res.data.user.email}! Standard accounts can browse Discover & Submit opportunities; ask an admin to grant Admin access for console login.`
        );
        setAuthMode('login');
      }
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

  async function handleDeleteOpportunity(id) {
    if (!window.confirm('Delete this opportunity permanently?')) return;
    setError('');
    setNotice('');
    try {
      await adminApi.deleteOpportunity(token, id);
      setNotice('Opportunity deleted.');
      await loadDashboard(token, currentFilters());
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleToggleSource(id, enabled) {
    setError('');
    try {
      await adminApi.toggleSource(token, id, !enabled);
      await loadDashboard(token, currentFilters());
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDeleteSource(id) {
    if (!window.confirm('Remove this auto-sync source?')) return;
    setError('');
    try {
      await adminApi.deleteSource(token, id);
      setNotice('Source removed.');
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

  async function handleRoleChange(userId, newRole, isSelf) {
    setError('');
    setNotice('');
    try {
      await adminApi.updateUserRole(token, userId, newRole);
      if (isSelf && newRole === 'user') {
        handleLogout();
        return;
      }
      setNotice(`Updated user role to ${newRole}.`);
      await loadDashboard(token, currentFilters());
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDeleteMyAccount() {
    if (!window.confirm('Permanently delete your account and preferences?')) return;
    try {
      await adminApi.deleteMyAccount(token);
      handleLogout();
    } catch (err) {
      setError(err.message);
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
      <main className="auth-page">
        <section className="auth-hero">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 24 }}>
              <img
                src="/mauka-logo.png"
                alt="MAUKA logo"
                width={52}
                height={52}
                style={{ borderRadius: 14, boxShadow: '0 8px 24px rgba(0,0,0,0.28)' }}
              />
              <div>
                <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-0.02em' }}>MAUKA</div>
                <div style={{ fontSize: 12.5, color: '#c7d2fe' }}>Verified Opportunity Intelligence</div>
              </div>
            </div>

            <div className="auth-hero-pill">
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#34d399' }} />
              Jaipur-First • All-India Coverage
            </div>

            <h1 style={{ fontSize: 34, lineHeight: 1.18, margin: '18px 0 12px', fontWeight: 800, letterSpacing: '-0.02em' }}>
              Curate &amp; verify India&apos;s most trusted opportunities.
            </h1>
            <p style={{ margin: 0, color: '#cbd5e1', fontSize: 15, lineHeight: 1.6, maxWidth: 460 }}>
              Manage live auto-synced feeds, review organizer submissions, moderate user reports, and keep every deadline verified.
            </p>

            <div className="auth-feature-list">
              <div className="auth-feature-item">
                <div className="auth-feature-icon">⚡</div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>6-Hour Live Auto-Sync</div>
                  <div style={{ fontSize: 12.5, color: '#cbd5e1', marginTop: 2 }}>
                    Remotive, Devpost, Codeforces, Himalayas, JSearch &amp; custom RSS feeds.
                  </div>
                </div>
              </div>
              <div className="auth-feature-item">
                <div className="auth-feature-icon">📍</div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>28 States &amp; 400+ Cities</div>
                  <div style={{ fontSize: 12.5, color: '#cbd5e1', marginTop: 2 }}>
                    Strict skill, goal &amp; city matching across jobs, hackathons, scholarships &amp; talent events.
                  </div>
                </div>
              </div>
              <div className="auth-feature-item">
                <div className="auth-feature-icon">🛡️</div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>1-Click Moderation &amp; Audit Logs</div>
                  <div style={{ fontSize: 12.5, color: '#cbd5e1', marginTop: 2 }}>
                    Full verification queue, user reports resolution, and RBAC team management.
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', fontSize: 13.5, paddingTop: 12, borderTop: '1px solid rgba(255,255,255,0.12)' }}>
            <Link href="/landing" style={{ color: '#e0e7ff', fontWeight: 600, textDecoration: 'none' }}>
              Landing Page →
            </Link>
            <Link href="/discover" style={{ color: '#e0e7ff', fontWeight: 600, textDecoration: 'none' }}>
              Browse Public Feed →
            </Link>
            <Link href="/submit" style={{ color: '#e0e7ff', fontWeight: 600, textDecoration: 'none' }}>
              Organizer? Submit Opportunity →
            </Link>
          </div>
        </section>

        <section className="auth-form-pane">
          <div className="auth-card">
            <div className="auth-tabs" role="tablist">
              <button
                type="button"
                className={`auth-tab ${authMode === 'login' ? 'active' : ''}`}
                onClick={() => {
                  setAuthMode('login');
                  setAuthError('');
                }}
              >
                Sign In
              </button>
              <button
                type="button"
                className={`auth-tab ${authMode === 'signup' ? 'active' : ''}`}
                onClick={() => {
                  setAuthMode('signup');
                  setAuthError('');
                }}
              >
                Sign Up
              </button>
            </div>

            <div style={{ marginBottom: 18 }}>
              <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: '#0f172a' }}>
                {authMode === 'login' ? 'Welcome back' : 'Create your MAUKA account'}
              </h2>
              <p style={{ margin: '6px 0 0', fontSize: 13.5, color: '#64748b' }}>
                {authMode === 'login'
                  ? 'Sign in to access the MAUKA Admin Console.'
                  : 'Register with your name, email, and city to get started.'}
              </p>
            </div>

            {authNotice && (
              <div style={{ background: '#dcfce7', color: '#166534', padding: 12, borderRadius: 10, marginBottom: 14, fontSize: 13, lineHeight: 1.45 }}>
                {authNotice}
              </div>
            )}
            {authError && (
              <div style={{ background: '#fee2e2', color: '#991b1b', padding: 12, borderRadius: 10, marginBottom: 14, fontSize: 13, lineHeight: 1.45 }}>
                {authError}
              </div>
            )}

            <form
              className="form-grid"
              onSubmit={authMode === 'login' ? handleLogin : handleSignup}
              suppressHydrationWarning
            >
              {authMode === 'signup' && (
                <div>
                  <label className="auth-field-label">Full Name</label>
                  <input
                    className="input"
                    type="text"
                    placeholder="e.g. Divya Sharma"
                    value={signupName}
                    onChange={(e) => setSignupName(e.target.value)}
                    required
                  />
                </div>
              )}

              <div>
                <label className="auth-field-label">Email Address</label>
                <input
                  className="input"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="auth-field-label">Password</label>
                <div className="auth-password-wrap">
                  <input
                    className="input"
                    type={showPassword ? 'text' : 'password'}
                    placeholder={authMode === 'signup' ? 'Minimum 8 characters' : 'Enter your password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    style={{ paddingRight: 58 }}
                    required
                  />
                  <button
                    type="button"
                    className="auth-password-toggle"
                    onClick={() => setShowPassword((prev) => !prev)}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              {authMode === 'signup' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <label className="auth-field-label">City</label>
                    <input
                      className="input"
                      type="text"
                      placeholder="Jaipur"
                      value={signupCity}
                      onChange={(e) => setSignupCity(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className="auth-field-label">State</label>
                    <input
                      className="input"
                      type="text"
                      placeholder="Rajasthan"
                      value={signupState}
                      onChange={(e) => setSignupState(e.target.value)}
                    />
                  </div>
                </div>
              )}

              <button className="auth-submit-btn" type="submit" disabled={loading}>
                {loading
                  ? authMode === 'login'
                    ? 'Signing in...'
                    : 'Creating account...'
                  : authMode === 'login'
                    ? 'Sign In to Dashboard'
                    : 'Create Account'}
              </button>
            </form>

            <div style={{ marginTop: 18, textAlign: 'center', fontSize: 13, color: '#64748b' }}>
              {authMode === 'login' ? (
                <>
                  Don&apos;t have an account?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('signup');
                      setAuthError('');
                    }}
                    style={{ background: 'none', border: 0, color: 'var(--primary)', fontWeight: 700, cursor: 'pointer', padding: 0 }}
                  >
                    Sign Up
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('login');
                      setAuthError('');
                    }}
                    style={{ background: 'none', border: 0, color: 'var(--primary)', fontWeight: 700, cursor: 'pointer', padding: 0 }}
                  >
                    Sign In
                  </button>
                </>
              )}
            </div>
          </div>
        </section>
      </main>
    );
  }

  const pageTitle = {
    queue: 'Opportunities & Verification',
    sources: 'Auto-Sync RSS Sources',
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
            <span className="nav-count">{oppPagination.total}</span>
          </button>
          <button className={`nav-item ${tab === 'sources' ? 'active' : ''}`} onClick={() => setTab('sources')}>
            <span>RSS Sources</span>
            <span className="nav-count">{sourcesList.length}</span>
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
            <button className="btn" onClick={() => loadDashboard(token, currentFilters())} disabled={loading}>
              {loading ? 'Refreshing...' : '↻ Refresh'}
            </button>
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

          {metrics && tab !== 'profile' && (
            <section className="grid-4" style={{ marginBottom: 20 }}>
              <div className="metric-card success">
                <div className="metric-header">
                  <span className="metric-label">Active Listings</span>
                  <span className="metric-dot" />
                </div>
                <div className="metric-value">{metrics.activeListings}</div>
              </div>
              <div className="metric-card warning">
                <div className="metric-header">
                  <span className="metric-label">Pending Review</span>
                  <span className="metric-dot" />
                </div>
                <div className="metric-value">{metrics.pendingReview}</div>
              </div>
              <div className="metric-card danger">
                <div className="metric-header">
                  <span className="metric-label">Expired Listings</span>
                  <span className="metric-dot" />
                </div>
                <div className="metric-value">{metrics.expiredListings}</div>
              </div>
              <div className="metric-card">
                <div className="metric-header">
                  <span className="metric-label">Open Reports</span>
                  <span className="metric-dot" />
                </div>
                <div className="metric-value">{metrics.openReports}</div>
              </div>
            </section>
          )}

          {tab === 'queue' && (
            <section className="card" style={{ padding: 18 }}>
              {metrics && (metrics.categoryBreakdown?.length > 0 || metrics.topCities?.length > 0) && (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 14, paddingBottom: 12, borderBottom: '1px solid var(--border)' }}>
                  {(metrics.categoryBreakdown || []).map((c) => (
                    <button
                      key={c.category}
                      type="button"
                      className={`skill-chip ${categoryFilter === c.category ? 'active' : ''}`}
                      onClick={() => setCategoryFilter(categoryFilter === c.category ? '' : c.category)}
                    >
                      {CATEGORY_LABELS[c.category] || c.category} · {c.count}
                    </button>
                  ))}
                  {(metrics.topCities || []).slice(0, 4).map((c) => (
                    <button
                      key={c.city}
                      type="button"
                      className={`skill-chip ${cityFilter === c.city ? 'active' : ''}`}
                      onClick={() => setCityFilter(cityFilter === c.city ? '' : c.city)}
                    >
                      📍 {c.city} ({c.count})
                    </button>
                  ))}
                </div>
              )}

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
                  <input
                    className="input"
                    style={{ flex: '1 1 160px' }}
                    placeholder={stateFilter ? `Type city in ${stateFilter}...` : 'Type any city...'}
                    value={cityFilter}
                    onChange={(e) => setCityFilter(e.target.value)}
                  />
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
                                <button
                                  className="btn btn-sm"
                                  onClick={() => {
                                    setEditingOpportunity(item);
                                    setShowCreate(true);
                                  }}
                                >
                                  Edit
                                </button>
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
                                <button
                                  className="btn btn-sm btn-danger"
                                  onClick={() => handleDeleteOpportunity(item._id)}
                                >
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {oppPagination.totalPages > 1 && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
                        <span style={{ fontSize: 13, color: 'var(--muted)' }}>
                          Page {oppPagination.page} of {oppPagination.totalPages} ({oppPagination.total} total)
                        </span>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button
                            className="btn btn-sm"
                            disabled={oppPagination.page <= 1}
                            onClick={() => setPage((p) => Math.max(1, p - 1))}
                          >
                            ← Prev
                          </button>
                          <button
                            className="btn btn-sm"
                            disabled={oppPagination.page >= oppPagination.totalPages}
                            onClick={() => setPage((p) => p + 1)}
                          >
                            Next →
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </section>
          )}

          {tab === 'sources' && (
            <section className="card">
              <h2 style={{ marginTop: 0, fontSize: 18 }}>Saved Auto-Sync RSS &amp; Google Alert Sources</h2>
              <p style={{ color: 'var(--muted)', fontSize: 13, marginTop: 0, marginBottom: 14 }}>
                Enabled sources are automatically synced every 6 hours alongside built-in APIs.
              </p>
              <form onSubmit={handleSyncRss} className="filter-bar" suppressHydrationWarning>
                <input
                  className="input"
                  style={{ flex: '2 1 260px' }}
                  type="url"
                  placeholder="Paste Google Alerts RSS or Official RSS Feed URL (https://...)"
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
                  {syncing ? 'Importing...' : '+ Import & Auto-Sync RSS'}
                </button>
              </form>
              {sourcesList.length === 0 ? (
                <p style={{ color: 'var(--muted)' }}>
                  No custom RSS sources saved yet. Import a Google Alerts or RSS URL in the Opportunities tab to auto-save it here.
                </p>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table>
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Feed URL</th>
                        <th>City Tag</th>
                        <th>Last Checked</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sourcesList.map((src) => (
                        <tr key={src._id}>
                          <td style={{ fontWeight: 600 }}>{src.name}</td>
                          <td>
                            <a className="link-pill" href={src.officialUrl} target="_blank" rel="noreferrer">
                              Open Feed ↗
                            </a>
                          </td>
                          <td>{src.termsNotes || 'Not specified'}</td>
                          <td>{src.lastCheckedAt ? new Date(src.lastCheckedAt).toLocaleString() : 'Pending'}</td>
                          <td>
                            <span className={`badge ${src.enabled ? 'badge-approved' : 'badge-rejected'}`}>
                              {src.enabled ? 'Enabled' : 'Paused'}
                            </span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: 6 }}>
                              <button
                                className="btn btn-sm"
                                onClick={() => handleToggleSource(src._id, src.enabled)}
                              >
                                {src.enabled ? 'Pause' : 'Enable'}
                              </button>
                              <button
                                className="btn btn-sm btn-danger"
                                onClick={() => handleDeleteSource(src._id)}
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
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

          {tab === 'profile' && (() => {
            const currentSkills = profileForm.skillsText
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean);
            const toggleSkill = (skill) => {
              const exists = currentSkills.some((s) => s.toLowerCase() === skill.toLowerCase());
              const next = exists
                ? currentSkills.filter((s) => s.toLowerCase() !== skill.toLowerCase())
                : [...currentSkills, skill];
              setProfileForm({ ...profileForm, skillsText: next.join(', ') });
            };
            const stateCities =
              indiaLocations.find((s) => s.state === profileForm.state)?.cities || [];
            const initials = (profileForm.name || profileForm.email || 'A').trim()[0].toUpperCase();

            return (
              <section style={{ width: '100%' }}>
                <div className="profile-hero">
                  <div className="avatar-circle">{initials}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <h2 style={{ margin: 0, fontSize: 20, color: '#ffffff' }}>{profileForm.name || 'MAUKA Admin'}</h2>
                      <span
                        style={{
                          background: 'rgba(255,255,255,0.2)',
                          color: '#ffffff',
                          padding: '2px 10px',
                          borderRadius: 999,
                          fontSize: 11,
                          fontWeight: 700,
                          textTransform: 'uppercase',
                        }}
                      >
                        {profileForm.role || 'admin'}
                      </span>
                    </div>
                    <div style={{ color: 'rgba(255,255,255,0.82)', fontSize: 13.5, marginTop: 4 }}>
                      {profileForm.email} · {profileForm.city || 'Jaipur'}, {profileForm.state || 'Rajasthan'}
                    </div>
                  </div>
                </div>

                <div className="card" style={{ padding: 24 }}>
                  <h3 style={{ marginTop: 0, marginBottom: 4, fontSize: 16 }}>Account & Personalization Settings</h3>
                  <p style={{ color: 'var(--muted)', fontSize: 13, marginTop: 0, marginBottom: 18 }}>
                    Update your profile details, preferred location, and skills.
                  </p>

                  <form className="form-grid" onSubmit={handleSaveProfile} suppressHydrationWarning>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
                      <div className="field-group">
                        <label className="field-label">Full Name</label>
                        <input
                          className="input"
                          placeholder="Enter your name"
                          value={profileForm.name}
                          onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                          required
                        />
                      </div>
                      <div className="field-group">
                        <label className="field-label">Education / Qualification (Optional)</label>
                        <input
                          className="input"
                          placeholder="e.g. B.Tech, B.Com, 12th"
                          value={profileForm.educationLevel}
                          onChange={(e) => setProfileForm({ ...profileForm, educationLevel: e.target.value })}
                        />
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
                      <div className="field-group">
                        <label className="field-label">State / UT</label>
                        <select
                          className="select"
                          value={profileForm.state}
                          onChange={(e) => {
                            const nextState = e.target.value;
                            const nextCities = indiaLocations.find((s) => s.state === nextState)?.cities || [];
                            setProfileForm({
                              ...profileForm,
                              state: nextState,
                              city: nextCities[0] || profileForm.city,
                            });
                          }}
                        >
                          {indiaLocations.map((s) => (
                            <option key={s.state} value={s.state}>{s.state}</option>
                          ))}
                        </select>
                      </div>
                      <div className="field-group">
                        <label className="field-label">City (Type any city in India)</label>
                        <input
                          className="input"
                          placeholder="Type any city (e.g. Bhilwara, Jaipur, Kota...)"
                          value={profileForm.city}
                          onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                        />
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
                      <div className="field-group">
                        <label className="field-label">Primary Goal</label>
                        <select
                          className="select"
                          value={profileForm.primaryGoal}
                          onChange={(e) => setProfileForm({ ...profileForm, primaryGoal: e.target.value })}
                        >
                          <option value="everything">Everything (All Categories)</option>
                          <option value="talent">Talent & Hobbies</option>
                          <option value="jobs">Jobs & Career</option>
                          <option value="student">Student Opportunities</option>
                        </select>
                      </div>
                      <div className="field-group">
                        <label className="field-label">Gender (Optional)</label>
                        <select
                          className="select"
                          value={profileForm.gender}
                          onChange={(e) => setProfileForm({ ...profileForm, gender: e.target.value })}
                        >
                          <option value="prefer_not_to_say">Prefer not to say</option>
                          <option value="female">Female</option>
                          <option value="male">Male</option>
                          <option value="other">Other</option>
                        </select>
                      </div>
                    </div>

                    <div className="field-group">
                      <label className="field-label">Skills & Interests (Click to toggle)</label>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 2, marginBottom: 6 }}>
                        {SUGGESTED_SKILLS.map((skill) => {
                          const active = currentSkills.some((s) => s.toLowerCase() === skill.toLowerCase());
                          return (
                            <button
                              key={skill}
                              type="button"
                              className={`skill-chip ${active ? 'active' : ''}`}
                              onClick={() => toggleSkill(skill)}
                            >
                              {active ? `✓ ${skill}` : `+ ${skill}`}
                            </button>
                          );
                        })}
                      </div>
                      <input
                        className="input"
                        placeholder="Custom skills (comma separated, e.g. Guitar, UI Design)"
                        value={profileForm.skillsText}
                        onChange={(e) => setProfileForm({ ...profileForm, skillsText: e.target.value })}
                      />
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, paddingTop: 8, borderTop: '1px solid var(--border)' }}>
                      <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap' }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={notifyNew}
                            onChange={(e) => setNotifyNew(e.target.checked)}
                          />
                          New opportunity alerts
                        </label>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={notifyDeadline}
                            onChange={(e) => setNotifyDeadline(e.target.checked)}
                          />
                          Deadline reminders
                        </label>
                      </div>
                      <button className="btn btn-primary" style={{ padding: '10px 22px' }} type="submit" disabled={savingProfile}>
                        {savingProfile ? 'Saving...' : 'Save Profile & Settings'}
                      </button>
                    </div>
                  </form>
                </div>

                <div className="card" style={{ padding: 24, marginTop: 18 }}>
                  <h3 style={{ marginTop: 0, marginBottom: 4, fontSize: 16 }}>Users & Role Management (Admin ↔ Normal User)</h3>
                  <p style={{ color: 'var(--muted)', fontSize: 13, marginTop: 0, marginBottom: 14 }}>
                    Switch any account between <strong>Admin</strong> and <strong>Normal User</strong>.
                  </p>
                  <div style={{ overflowX: 'auto' }}>
                    <table>
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Email</th>
                          <th>City</th>
                          <th>Role</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {usersList.map((u) => {
                          const isSelf = u.email === profileForm.email;
                          return (
                            <tr key={u._id}>
                              <td style={{ fontWeight: 600 }}>{u.name} {isSelf ? '(You)' : ''}</td>
                              <td>{u.email}</td>
                              <td>{u.city || 'Jaipur'}</td>
                              <td>
                                <span className={`badge ${u.role === 'admin' ? 'badge-approved' : 'badge-pending'}`}>
                                  {u.role}
                                </span>
                              </td>
                              <td>
                                {u.role === 'admin' ? (
                                  <button
                                    className="btn btn-sm"
                                    type="button"
                                    onClick={() => handleRoleChange(u._id, 'user', isSelf)}
                                  >
                                    Switch to Normal User
                                  </button>
                                ) : (
                                  <button
                                    className="btn btn-sm btn-primary"
                                    type="button"
                                    onClick={() => handleRoleChange(u._id, 'admin', isSelf)}
                                  >
                                    Make Admin
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                    {oppPagination.totalPages > 1 && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
                        <span style={{ fontSize: 13, color: 'var(--muted)' }}>
                          Page {oppPagination.page} of {oppPagination.totalPages} ({oppPagination.total} total)
                        </span>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button
                            className="btn btn-sm"
                            disabled={oppPagination.page <= 1}
                            onClick={() => setPage((p) => Math.max(1, p - 1))}
                          >
                            ← Prev
                          </button>
                          <button
                            className="btn btn-sm"
                            disabled={oppPagination.page >= oppPagination.totalPages}
                            onClick={() => setPage((p) => p + 1)}
                          >
                            Next →
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="card" style={{ padding: 20, marginTop: 18, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>Account Actions</div>
                    <div style={{ color: 'var(--muted)', fontSize: 12.5 }}>Sign out or permanently delete your account.</div>
                  </div>
                  <div style={{ display: 'flex', gap: 10 }}>
                    <Link href="/submit" className="btn">Open Public Submit Form</Link>
                    <button className="btn" type="button" onClick={handleLogout}>Logout</button>
                    <button className="btn btn-danger" type="button" onClick={handleDeleteMyAccount}>Delete Account</button>
                  </div>
                </div>
              </section>
            );
          })()}
        </main>
      </div>

      {showCreate && (
        <CreateDraftModal
          token={token}
          initialOpportunity={editingOpportunity}
          onClose={() => {
            setShowCreate(false);
            setEditingOpportunity(null);
          }}
          onCreated={() => loadDashboard(token, currentFilters())}
        />
      )}
    </div>
  );
}
