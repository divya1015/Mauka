'use client';

import { useState } from 'react';
import { adminApi } from '../lib/api';

const CATEGORIES = [
  { id: 'talent_creative', label: 'Talent & Creative' },
  { id: 'competitions', label: 'Competitions' },
  { id: 'jobs', label: 'Jobs' },
  { id: 'internships_training', label: 'Internships & Training' },
  { id: 'events_experiences', label: 'Events & Experiences' },
  { id: 'scholarships_programmes', label: 'Scholarships & Programmes' },
];

export default function CreateDraftModal({ token, initialOpportunity = null, onClose, onCreated }) {
  const isEdit = Boolean(initialOpportunity?._id);
  const [form, setForm] = useState({
    title: initialOpportunity?.title || '',
    category: initialOpportunity?.category || 'competitions',
    organizationName: initialOpportunity?.organizationName || '',
    city: initialOpportunity?.city || 'Jaipur',
    state: initialOpportunity?.state || 'Rajasthan',
    mode: initialOpportunity?.mode || 'not_specified',
    sourceUrl: initialOpportunity?.sourceUrl || '',
    officialApplyUrl: initialOpportunity?.officialApplyUrl || '',
    offlineContactRoute: initialOpportunity?.offlineContactRoute || '',
    description: initialOpportunity?.description || '',
    deadline: initialOpportunity?.deadline ? String(initialOpportunity.deadline).slice(0, 10) : '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const payload = {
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
      };
      if (isEdit) {
        await adminApi.updateOpportunity(token, initialOpportunity._id, payload);
      } else {
        await adminApi.createDraft(token, payload);
      }
      onCreated();
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.55)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        zIndex: 50,
      }}
    >
      <div className="card" style={{ width: '100%', maxWidth: 620, maxHeight: '90vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 style={{ margin: 0, fontSize: 18 }}>
            {isEdit ? 'Edit Opportunity' : 'Create Verified Opportunity'}
          </h2>
          <button className="btn" onClick={onClose} type="button">Close</button>
        </div>

        {error && (
          <div style={{ background: '#fee2e2', color: '#991b1b', padding: 10, borderRadius: 8, marginBottom: 12 }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="form-grid" suppressHydrationWarning>
          <input
            className="input"
            placeholder="Exact source-backed title *"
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
              <option value="not_specified">Mode: Not specified</option>
              <option value="online">Online</option>
              <option value="offline">Offline</option>
              <option value="hybrid">Hybrid</option>
            </select>
          </div>

          <input
            className="input"
            placeholder="Real company / organizer / issuing authority *"
            value={form.organizationName}
            onChange={(e) => setForm({ ...form, organizationName: e.target.value })}
            required
          />

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
            <input
              className="input"
              placeholder="City (default Jaipur)"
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
            placeholder="Traceable Source URL (https://...) *"
            value={form.sourceUrl}
            onChange={(e) => setForm({ ...form, sourceUrl: e.target.value })}
            required
          />

          <input
            className="input"
            type="url"
            placeholder="Official Application / Registration URL (https://...)"
            value={form.officialApplyUrl}
            onChange={(e) => setForm({ ...form, officialApplyUrl: e.target.value })}
          />

          <input
            className="input"
            placeholder="Or verified offline contact route (if no online URL)"
            value={form.offlineContactRoute}
            onChange={(e) => setForm({ ...form, offlineContactRoute: e.target.value })}
          />

          <textarea
            className="textarea"
            rows={4}
            placeholder="Source-backed description (do not invent unconfirmed details) *"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            required
          />

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button className="btn" type="button" onClick={onClose}>Cancel</button>
            <button className="btn btn-primary" type="submit" disabled={submitting}>
              {submitting ? 'Saving...' : (isEdit ? 'Save Changes' : 'Publish Opportunity')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
