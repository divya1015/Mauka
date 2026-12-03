'use client';

import Link from 'next/link';

const CATEGORIES = [
  { id: 'talent_creative', icon: '🎤', title: 'Talent & Creative', desc: 'Singing, dancing, acting, auditions, open mics, poetry & photography.' },
  { id: 'competitions', icon: '🏆', title: 'Competitions', desc: 'Hackathons, coding contests, debate, quizzes, business plans & sports.' },
  { id: 'jobs', icon: '💼', title: 'Verified Jobs', desc: 'Fresher, experienced, full-time, part-time & remote career roles.' },
  { id: 'internships_training', icon: '🎓', title: 'Internships & Training', desc: 'Paid internships, apprenticeships, live projects & skill bootcamps.' },
  { id: 'events_experiences', icon: '🎪', title: 'Events & Workshops', desc: 'College fests, youth summits, startup meetups & creative workshops.' },
  { id: 'scholarships_programmes', icon: '🌟', title: 'Scholarships & Fellowships', desc: 'National scholarships, fellowships, youth exchanges & govt schemes.' },
];

const STATS = [
  { value: '450+', label: 'Live Verified Opportunities' },
  { value: '6', label: 'Youth & Career Categories' },
  { value: '35+', label: 'Indian States & UTs' },
  { value: '100%', label: 'Source-Backed & Scam-Free' },
];

const STEPS = [
  { num: '01', title: 'Pick Your Goal & Skills', desc: 'Select Talent, Jobs, Student Opportunities, or Everything — plus your skills & Indian city.' },
  { num: '02', title: 'Get Personalized Feed', desc: 'See only verified listings matching your interests, mode (Online/Offline), and deadline.' },
  { num: '03', title: 'Apply Directly & Track', desc: 'Open official organizer links in 1 tap, bookmark favorites, and get deadline reminders.' },
];

const MARQUEE_ITEMS = [
  '🎤 Singing & Dance Auditions',
  '🏆 National Hackathons',
  '💼 Jaipur & India Jobs',
  '🎓 Paid Internships',
  '🎨 Creative Workshops',
  '🌟 Scholarships & Fellowships',
  '💻 Coding Contests',
  '📍 State & Multi-City Filter',
];

export default function LandingPage() {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <section className="landing-dark-hero">
        <div className="hero-orb hero-orb-1" />
        <div className="hero-orb hero-orb-2" />

        <header className="landing-nav">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <img src="/mauka-logo.png" alt="MAUKA" width={36} height={36} style={{ borderRadius: 10 }} />
            <div>
              <div style={{ fontWeight: 800, fontSize: 18, letterSpacing: 0.6 }}>MAUKA</div>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>Opportunity Discovery</div>
            </div>
          </div>
          <nav style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <Link
              href="/discover"
              className="btn"
              style={{ background: 'rgba(255,255,255,0.08)', color: '#fff', borderColor: 'rgba(255,255,255,0.16)' }}
            >
              Explore Feed
            </Link>
            <Link
              href="/submit"
              className="btn"
              style={{ background: 'rgba(255,255,255,0.08)', color: '#fff', borderColor: 'rgba(255,255,255,0.16)' }}
            >
              + Submit Opportunity
            </Link>
            <Link href="/" className="btn btn-primary">Admin Login</Link>
          </nav>
        </header>

        <div className="landing-container landing-hero-grid">
          <div className="animate-up">
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '6px 14px',
                borderRadius: 999,
                background: 'rgba(255, 255, 255, 0.1)',
                border: '1px solid rgba(255, 255, 255, 0.18)',
                color: '#e2e8f0',
                fontSize: 12,
                fontWeight: 600,
                marginBottom: 20,
              }}
            >
              <span className="pulse-dot" />
              JAIPUR-FIRST · LIVE ACROSS INDIA
            </div>

            <h1
              className="gradient-text"
              style={{
                margin: 0,
                fontSize: 'clamp(34px, 5vw, 54px)',
                fontWeight: 800,
                lineHeight: 1.1,
                letterSpacing: '-0.03em',
              }}
            >
              Har talent ko ek mauka.
              <br />
              Har youth ko ek opportunity.
            </h1>

            <p style={{ fontSize: 16.5, color: '#cbd5e1', marginTop: 18, marginBottom: 28, maxWidth: 540, lineHeight: 1.65 }}>
              One trusted platform for verified jobs, internships, hackathons, singing &amp; dance auditions, workshops,
              and scholarships — personalized to your skills and city.
            </p>

            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <Link
                href="/discover"
                className="btn"
                style={{
                  background: 'linear-gradient(135deg, #f59e0b 0%, #f97316 100%)',
                  color: '#0f172a',
                  border: 'none',
                  padding: '14px 26px',
                  fontSize: 15,
                  fontWeight: 700,
                }}
              >
                Explore Live Opportunities →
              </Link>
              <Link
                href="/submit"
                className="btn"
                style={{
                  background: 'rgba(255,255,255,0.1)',
                  color: '#ffffff',
                  borderColor: 'rgba(255,255,255,0.22)',
                  padding: '14px 22px',
                  fontSize: 15,
                }}
              >
                Post an Opportunity
              </Link>
            </div>
          </div>

          <div className="animate-up-delay">
            <div className="phone-mockup">
              <div className="phone-notch" />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <img src="/mauka-logo.png" alt="MAUKA" width={24} height={24} style={{ borderRadius: 6 }} />
                  <span style={{ fontWeight: 800, fontSize: 14 }}>MAUKA</span>
                </div>
                <span style={{ fontSize: 11, background: 'rgba(99,102,241,0.3)', padding: '3px 10px', borderRadius: 999 }}>
                  📍 Jaipur &amp; India
                </span>
              </div>

              <div className="mock-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 6 }}>
                  <span style={{ color: '#f472b6', fontWeight: 700 }}>Talent &amp; Creative</span>
                  <span style={{ color: '#4ade80', fontWeight: 600 }}>★ Matches you</span>
                </div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>Dance &amp; Live Music Auditions</div>
                <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>Jaipur · Official Organizer Link</div>
              </div>

              <div className="mock-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 6 }}>
                  <span style={{ color: '#a78bfa', fontWeight: 700 }}>Competitions</span>
                  <span style={{ color: '#4ade80', fontWeight: 600 }}>Verified ✓</span>
                </div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>National Coding &amp; AI Hackathons</div>
                <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>Online / Hybrid · Direct Apply</div>
              </div>

              <div className="mock-card" style={{ marginBottom: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 6 }}>
                  <span style={{ color: '#60a5fa', fontWeight: 700 }}>Jobs &amp; Internships</span>
                  <span style={{ color: '#fbbf24', fontWeight: 600 }}>⏰ Closing Soon</span>
                </div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>Verified Fresher &amp; Intern Roles</div>
                <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>Jaipur, Delhi, Mumbai, Bengaluru</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="marquee-wrap">
        <div className="marquee-track">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
            <span key={idx}>{item}</span>
          ))}
        </div>
      </div>

      <section className="landing-container" style={{ padding: '44px 24px 12px' }}>
        <div className="grid-4">
          {STATS.map((s) => (
            <div key={s.label} className="card" style={{ textAlign: 'center', padding: 22 }}>
              <div style={{ fontSize: 32, fontWeight: 800, color: 'var(--primary)' }}>{s.value}</div>
              <div style={{ fontSize: 13, color: 'var(--muted)', fontWeight: 600, marginTop: 4 }}>{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="landing-container" style={{ padding: '48px 24px' }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <h2 style={{ margin: 0, fontSize: 30, fontWeight: 800 }}>Explore by Category</h2>
          <p style={{ color: 'var(--muted)', marginTop: 8 }}>
            Click any category to browse real, verified opportunities right now.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 16 }}>
          {CATEGORIES.map((c) => (
            <Link key={c.id} href={`/discover?category=${c.id}`} className="card landing-card-hover">
              <div style={{ fontSize: 30, marginBottom: 10 }}>{c.icon}</div>
              <h3 style={{ margin: '0 0 6px', fontSize: 17 }}>{c.title}</h3>
              <p style={{ margin: 0, color: 'var(--muted)', fontSize: 13.5, lineHeight: 1.55 }}>{c.desc}</p>
            </Link>
          ))}
        </div>
      </section>

      <section style={{ background: '#ffffff', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)', padding: '56px 24px' }}>
        <div className="landing-container">
          <div style={{ textAlign: 'center', marginBottom: 34 }}>
            <h2 style={{ margin: 0, fontSize: 30, fontWeight: 800 }}>How MAUKA Works</h2>
            <p style={{ color: 'var(--muted)', marginTop: 8 }}>Simple, fast, and 100% transparent.</p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 18 }}>
            {STEPS.map((st) => (
              <div key={st.num} className="card" style={{ background: 'var(--surface-subtle)' }}>
                <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--primary)', marginBottom: 8 }}>{st.num}</div>
                <h3 style={{ margin: '0 0 8px', fontSize: 17 }}>{st.title}</h3>
                <p style={{ margin: 0, color: 'var(--muted)', fontSize: 13.5, lineHeight: 1.55 }}>{st.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="landing-container" style={{ padding: '56px 24px' }}>
        <div
          className="card"
          style={{
            background: 'linear-gradient(135deg, #0f172a 0%, #312e81 60%, #4338ca 100%)',
            color: '#ffffff',
            padding: '44px 28px',
            textAlign: 'center',
          }}
        >
          <h2 style={{ margin: 0, fontSize: 30, fontWeight: 800 }}>Ready to Find Your Next Mauka?</h2>
          <p style={{ color: '#cbd5e1', marginTop: 10, marginBottom: 24, fontSize: 15.5 }}>
            Browse 450+ live verified opportunities across Jaipur and All India.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
            <Link
              href="/discover"
              className="btn"
              style={{ background: '#fbbf24', color: '#0f172a', border: 'none', padding: '13px 26px', fontSize: 15, fontWeight: 700 }}
            >
              Open Public Feed →
            </Link>
            <Link
              href="/submit"
              className="btn"
              style={{ background: 'rgba(255,255,255,0.12)', color: '#ffffff', borderColor: 'rgba(255,255,255,0.25)', padding: '13px 22px', fontSize: 15 }}
            >
              Submit an Opportunity
            </Link>
          </div>
        </div>
      </section>

      <footer style={{ textAlign: 'center', padding: '20px 16px 36px', color: 'var(--muted)', fontSize: 13 }}>
        MAUKA — Har talent ko ek mauka. Har youth ko ek opportunity.
      </footer>
    </div>
  );
}
