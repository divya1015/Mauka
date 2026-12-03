'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../../lib/api';

const CATEGORIES = [
  { id: '', label: 'All Categories' },
  { id: 'talent_creative', label: 'Talent & Creative' },
  { id: 'competitions', label: 'Competitions & Hackathons' },
  { id: 'jobs', label: 'Jobs' },
  { id: 'internships_training', label: 'Internships & Training' },
  { id: 'events_experiences', label: 'Events & Workshops' },
  { id: 'scholarships_programmes', label: 'Scholarships' },
];

export default function PublicDiscoverPage() {
  const [items, setItems] = useState([]);
  const [indiaLocations, setIndiaLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState('');

  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [city, setCity] = useState('');
  const [closingSoon, setClosingSoon] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const initialCat = params.get('category');
    if (initialCat) setCategory(initialCat);
  }, []);

  const loadFeed = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [feedRes, locRes] = await Promise.all([
        adminApi.listPublicOpportunities({ q, category, state: stateFilter, city, closingSoon }),
        indiaLocations.length === 0 ? adminApi.getIndiaLocations() : Promise.resolve({ data: indiaLocations }),
      ]);
      setItems(feedRes.data || []);
      if (indiaLocations.length === 0) setIndiaLocations(locRes.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [q, category, stateFilter, city, closingSoon, indiaLocations]);

  useEffect(() => {
    loadFeed();
  }, [category, stateFilter, city, closingSoon]); // eslint-disable-line react-hooks/exhaustive-deps

  function handleShare(item) {
    const link = item.officialApplyUrl || item.sourceUrl;
    const text = `${item.title} — ${item.organizationName} (${item.city || 'India'})\nApply: ${link}`;
    navigator.clipboard?.writeText(text);
    setCopiedId(item._id);
    setTimeout(() => setCopiedId(''), 2000);
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <header className="topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <img src="/mauka-logo.png" alt="MAUKA" width={38} height={38} style={{ borderRadius: 10 }} />
          <div>
            <div style={{ fontWeight: 800, fontSize: 18, color: 'var(--primary)' }}>MAUKA Discover</div>
            <div style={{ fontSize: 12, color: 'var(--muted)' }}>Verified jobs, talent, competitions & events across India</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Link href="/landing" className="btn">Home</Link>
          <Link href="/submit" className="btn">+ Submit Opportunity</Link>
          <Link href="/" className="btn btn-primary">Admin Login</Link>
        </div>
      </header>

      <main className="content">
        <section className="card" style={{ marginBottom: 20 }}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadFeed();
            }}
            className="filter-bar"
            style={{ marginBottom: 12 }}
          >
            <input
              className="input"
              style={{ flex: '2 1 240px' }}
              placeholder="Search skills, hobbies, jobs, hackathons..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <select
              className="select"
              style={{ flex: '1 1 170px' }}
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
            >
              <option value="">All India (States)</option>
              {indiaLocations.map((s) => (
                <option key={s.state} value={s.state}>{s.state}</option>
              ))}
            </select>
            <input
              className="input"
              style={{ flex: '1 1 150px' }}
              placeholder="Type any city..."
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />
            <button className="btn btn-primary" type="submit">Search</button>
          </form>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            {CATEGORIES.map((c) => (
              <button
                key={c.id || 'all'}
                type="button"
                className={`skill-chip ${category === c.id ? 'active' : ''}`}
                onClick={() => setCategory(c.id)}
              >
                {c.label}
              </button>
            ))}
            <button
              type="button"
              className={`skill-chip ${closingSoon ? 'active' : ''}`}
              onClick={() => setClosingSoon(!closingSoon)}
            >
              ⏰ Closing Soon (7d)
            </button>
          </div>
        </section>

        {error && (
          <div style={{ background: '#fee2e2', color: '#991b1b', padding: 12, borderRadius: 10, marginBottom: 16 }}>
            {error}
          </div>
        )}

        {loading ? (
          <p style={{ color: 'var(--muted)' }}>Loading verified opportunities...</p>
        ) : items.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 40, color: 'var(--muted)' }}>
            No verified opportunities matched these filters. Try clearing city or switching to All Categories.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16 }}>
            {items.map((item) => (
              <article key={item._id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="cat-pill" style={{ marginTop: 0 }}>{item.category}</span>
                  <span className="badge badge-approved">Verified</span>
                </div>
                <h2 style={{ margin: 0, fontSize: 16.5, lineHeight: 1.35 }}>{item.title}</h2>
                <div style={{ fontSize: 13, color: 'var(--muted)', fontWeight: 500 }}>
                  {item.organizationName} · {item.city || 'Not specified'}
                </div>
                <p style={{ margin: 0, fontSize: 13, color: '#334155', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                  {item.description}
                </p>
                <div style={{ marginTop: 'auto', paddingTop: 10, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {item.officialApplyUrl && (
                    <a className="btn btn-sm btn-primary" href={item.officialApplyUrl} target="_blank" rel="noreferrer">
                      Apply ↗
                    </a>
                  )}
                  <a className="btn btn-sm" href={item.sourceUrl} target="_blank" rel="noreferrer">
                    Source ↗
                  </a>
                  <button className="btn btn-sm" type="button" onClick={() => handleShare(item)}>
                    {copiedId === item._id ? 'Copied ✓' : 'Share'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
