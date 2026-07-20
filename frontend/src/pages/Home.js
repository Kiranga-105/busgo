import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCities } from '../api/schedules';

const FEATURES = [
  { icon: '🎟️', title: 'Easy Booking', desc: 'Book tickets in minutes with our simple and intuitive booking flow' },
  { icon: '💺', title: 'Seat Selection', desc: 'Choose your preferred seat with our interactive visual seat map' },
  { icon: '💳', title: 'Secure Payment', desc: 'Pay safely with UPI, cards, net banking or digital wallets' },
  { icon: '📱', title: 'Digital Tickets', desc: 'Get QR-coded digital tickets instantly delivered to your device' },
  { icon: '🔔', title: 'Live Updates', desc: 'Receive real-time notifications about your journey status' },
  { icon: '🛡️', title: 'Trusted Platform', desc: 'Thousands of verified bus operators, millions of happy travellers' },
];

const Home = () => {
  const [cities, setCities] = useState([]);
  const [form, setForm] = useState({ source: '', destination: '', date: '' });
  const navigate = useNavigate();

  useEffect(() => {
    getCities()
      .then(data => setCities(data.results || data || []))
      .catch(() => {});
  }, []);

  const today = new Date().toISOString().split('T')[0];

  const handleSearch = (e) => {
    e.preventDefault();
    if (!form.source || !form.destination || !form.date) return;
    navigate(`/search?${new URLSearchParams(form).toString()}`);
  };

  const swapCities = () => {
    setForm(f => ({ ...f, source: f.destination, destination: f.source }));
  };

  return (
    <div>
      {/* ── Hero / Search ── */}
      <div className="search-hero">
        <h1 className="search-hero-title">
          Travel Smarter,<br />Book Faster 🚌
        </h1>
        <p className="search-hero-subtitle">
          Search thousands of bus routes across India — instant booking, digital tickets
        </p>

        <div className="search-form-card animate-slide-up">
          <form onSubmit={handleSearch}>
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr auto 1fr 1fr auto',
              gap: '0.75rem',
              alignItems: 'flex-end',
            }}>
              {/* From */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <label className="form-label" style={{ marginBottom: 0 }}>🏙️ From</label>
                <select
                  className="form-control"
                  value={form.source}
                  onChange={e => setForm(f => ({ ...f, source: e.target.value }))}
                  required
                >
                  <option value="">Departure city</option>
                  {cities.map(c => (
                    <option key={c.id} value={c.id}>{c.name}, {c.state}</option>
                  ))}
                </select>
              </div>

              {/* Swap */}
              <div style={{ display: 'flex', alignItems: 'flex-end', paddingBottom: '1px' }}>
                <button
                  type="button"
                  className="search-swap-btn"
                  onClick={swapCities}
                  title="Swap cities"
                  style={{ flexShrink: 0 }}
                >
                  ⇄
                </button>
              </div>

              {/* To */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <label className="form-label" style={{ marginBottom: 0 }}>📍 To</label>
                <select
                  className="form-control"
                  value={form.destination}
                  onChange={e => setForm(f => ({ ...f, destination: e.target.value }))}
                  required
                >
                  <option value="">Destination city</option>
                  {cities.map(c => (
                    <option key={c.id} value={c.id}>{c.name}, {c.state}</option>
                  ))}
                </select>
              </div>

              {/* Date */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <label className="form-label" style={{ marginBottom: 0 }}>📅 Travel Date</label>
                <input
                  type="date"
                  className="form-control"
                  min={today}
                  value={form.date}
                  onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
                  required
                />
              </div>

              {/* Search button */}
              <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                <button type="submit" className="btn btn-primary btn-lg" style={{ whiteSpace: 'nowrap', height: '2.75rem' }}>
                  🔍 Search
                </button>
              </div>
            </div>
          </form>
        </div>

        {/* Stats bar */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: '2.5rem', marginTop: '2rem', position: 'relative' }}>
          {[
            { val: '500+', label: 'Routes' },
            { val: '1,200+', label: 'Bus Operators' },
            { val: '50K+', label: 'Happy Travellers' },
          ].map(s => (
            <div key={s.label} style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '1.5rem', fontWeight: 900, color: 'white', letterSpacing: '-0.03em' }}>{s.val}</div>
              <div style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.65)', marginTop: 2, fontWeight: 500 }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Features ── */}
      <div className="container" style={{ padding: '4rem 1.25rem 3rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
          <h2 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--neutral-900)', letterSpacing: '-0.025em', marginBottom: '0.5rem' }}>
            Why Choose BusGo?
          </h2>
          <p style={{ color: 'var(--neutral-500)', fontSize: '1rem' }}>
            Everything you need for a smooth journey, all in one place
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.25rem' }}>
          {FEATURES.map(f => (
            <div
              key={f.title}
              className="card"
              style={{ textAlign: 'center', padding: '2rem 1.5rem', border: '1.5px solid var(--neutral-100)' }}
            >
              <div style={{
                fontSize: '2rem',
                marginBottom: '1rem',
                width: 60, height: 60,
                background: 'var(--brand-50)',
                borderRadius: 'var(--radius-lg)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                margin: '0 auto 1rem',
              }}>
                {f.icon}
              </div>
              <h3 style={{ fontWeight: 700, marginBottom: '0.5rem', color: 'var(--neutral-900)', fontSize: '1.05rem' }}>
                {f.title}
              </h3>
              <p style={{ color: 'var(--neutral-500)', fontSize: '0.875rem', lineHeight: 1.6 }}>
                {f.desc}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* ── CTA Banner ── */}
      <div style={{
        background: 'linear-gradient(135deg, var(--brand-900) 0%, var(--brand-700) 100%)',
        padding: '3rem 1.25rem',
        textAlign: 'center',
        marginTop: '1rem',
      }}>
        <h2 style={{ color: 'white', fontSize: '1.75rem', fontWeight: 800, letterSpacing: '-0.025em', marginBottom: '0.75rem' }}>
          Ready to hit the road?
        </h2>
        <p style={{ color: 'rgba(255,255,255,0.72)', marginBottom: '1.5rem', fontSize: '0.95rem' }}>
          Join thousands of travellers booking smarter with BusGo every day
        </p>
        <button
          className="btn btn-lg"
          style={{ background: 'white', color: 'var(--brand-800)', fontWeight: 700 }}
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        >
          Book Now →
        </button>
      </div>
    </div>
  );
};

export default Home;