'use client';

import Link from 'next/link';
import { useState } from 'react';
import { adminApi } from '../../lib/api';

const CATEGORIES = [
  { id: 'talent_creative', label: 'Talent & Creative (Singing, Dance, Acting, Art)' },
  { id: 'competitions', label: 'Competitions & Hackathons' },
  { id: 'events_experiences', label: 'Events, Workshops & College Fests' },
  { id: 'internships_training', label: 'Internships & Training' },
  { id: 'jobs', label: 'Jobs (Fresher / Experienced)' },
  { id: 'scholarships_programmes', label: 'Scholarships & Fellowships' },
];

export default function SubmitOpportunityPage() {
  const [form, setForm] = useState({
    title: '',
    category: 'talent_creative',
    organizationName: '',
    city: 'Jaipur',
    state: 'Rajasthan',
    mode: 'offline',
    sourceUrl: '',
    officialApplyUrl: '',
    offlineContactRoute: '',
    description: '',
    deadline: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successId, setSuccessId] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccessId('');
    setSubmitting(true);
    try {
      const res = await adminApi.submitPublicOpportunity({
        title: form.title,
        category: form.category,
        organizationName: form.organizationName,
        city: form.city || 'Not specified',
        state: form.state || undefined,
        mode: form.mode,
        sourceUrl: form.sourceUrl,
        description: form.description,
        ...(form.officialApplyUrl ? { officialApplyUrl: form.officialApplyUrl } : {}),
        ...(form.offlineContactRoute ? { offlineContactRoute: form.offlineContactRoute } : {}),
        ...(form.deadline ? { deadline: form.deadline } : {}),
      });
      setSuccessId(res.data.id);
      setForm({
        title: '',
        category: 'talent_creative',
        organizationName: '',
        city: 'Jaipur',
        state: 'Rajasthan',
        mode: 'offline',
        sourceUrl: '',
        officialApplyUrl: '',
        offlineContactRoute: '',
        description: '',
        deadline: '',
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main style={{ minHeight: '100vh', padding: '32px 16px', display: 'flex', justifyContent: 'center' }}>
      <div className="card" style={{ width: '100%', maxWidth: 660, padding: 28, boxShadow: 'var(--shadow-md)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <img src="/mauka-logo.png" alt="MAUKA" width={42} height={42} style={{ borderRadius: 10 }} />
            <div>
              <h1 style={{ margin: 0, fontSize: 22 }}>Submit an Opportunity</h1>
              <div style={{ color: 'var(--muted)', fontSize: 13 }}>
                For organizers, academies, colleges & companies across India
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <Link href="/discover" className="btn">Public Feed</Link>
            <Link href="/" className="btn">Admin Login</Link>
          </div>
        </div>

        {successId && (
          <div style={{ background: '#dcfce7', color: '#166534', padding: 12, borderRadius: 10, marginBottom: 16, fontSize: 13.5 }}>
            Thank you! Your opportunity has been submitted to the MAUKA verification queue (Ref: {successId}).
          </div>
        )}

        {error && (
          <div style={{ background: '#fee2e2', color: '#991b1b', padding: 12, borderRadius: 10, marginBottom: 16, fontSize: 13.5 }}>
            {error}
          </div>
        )}

        <form className="form-grid" onSubmit={handleSubmit} suppressHydrationWarning>
          <input
            className="input"
            placeholder="Exact Opportunity Title *"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            required
          />

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <select
              className="select"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
            <select
              className="select"
              value={form.mode}
              onChange={(e) => setForm({ ...form, mode: e.target.value })}
            >
              <option value="offline">Offline (In-Person)</option>
              <option value="online">Online</option>
              <option value="hybrid">Hybrid</option>
              <option value="not_specified">Not specified</option>
            </select>
          </div>

          <input
            className="input"
            placeholder="Organizer / Academy / College / Company Name *"
            value={form.organizationName}
            onChange={(e) => setForm({ ...form, organizationName: e.target.value })}
            required
          />

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
            <input
              className="input"
              placeholder="City (e.g. Jaipur)"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
            />
            <input
              className="input"
              placeholder="State (e.g. Rajasthan)"
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
            />
            <input
              className="input"
              type="date"
              value={form.deadline}
              onChange={(e) => setForm({ ...form, deadline: e.target.value })}
            />
          </div>

          <input
            className="input"
            type="url"
            placeholder="Official Source / Website URL (https://...) *"
            value={form.sourceUrl}
            onChange={(e) => setForm({ ...form, sourceUrl: e.target.value })}
            required
          />

          <input
            className="input"
            type="url"
            placeholder="Official Registration / Apply URL (https://...)"
            value={form.officialApplyUrl}
            onChange={(e) => setForm({ ...form, officialApplyUrl: e.target.value })}
          />

          <input
            className="input"
            placeholder="Or verified offline venue / contact route"
            value={form.offlineContactRoute}
            onChange={(e) => setForm({ ...form, offlineContactRoute: e.target.value })}
          />

          <textarea
            className="textarea"
            rows={4}
            placeholder="Confirmed details (eligibility, timings, prize/stipend if confirmed, fees if any) *"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            required
          />

          <button className="btn btn-primary" style={{ padding: '12px 16px' }} type="submit" disabled={submitting}>
            {submitting ? 'Submitting...' : 'Submit for Verification'}
          </button>
        </form>
      </div>
    </main>
  );
}
