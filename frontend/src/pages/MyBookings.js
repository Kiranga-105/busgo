import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getMyBookings, cancelBooking, requestRefund } from '../api/bookings';
import toast from 'react-hot-toast';

const fmtDT = (dt) => new Date(dt).toLocaleString('en-IN', {
  day: 'numeric', month: 'short', year: 'numeric',
  hour: '2-digit', minute: '2-digit', hour12: true,
});
const fmtTime = (dt) => new Date(dt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });

const StatusBadge = ({ status }) => {
  const map = { confirmed: 'badge-success', pending: 'badge-warning', cancelled: 'badge-danger', refunded: 'badge-secondary' };
  return <span className={`badge ${map[status] || 'badge-secondary'}`}>{status}</span>;
};

const TABS = [
  { key: 'all', label: 'All Bookings' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'past', label: 'Past' },
  { key: 'cancelled', label: 'Cancelled' },
];

const MyBookings = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const navigate = useNavigate();

  const loadBookings = useCallback(() => {
    setLoading(true);
    getMyBookings()
      .then(d => setBookings(d.results || d))
      .catch(() => toast.error('Failed to load bookings'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { loadBookings(); }, [loadBookings]);

  const now = new Date();
  const dep = (b) => b.schedule_info?.departure_time ? new Date(b.schedule_info.departure_time) : null;

  const filtered = bookings.filter(b => {
    const d = dep(b);
    if (activeTab === 'upcoming') return ['pending', 'confirmed'].includes(b.status) && d && d > now;
    if (activeTab === 'past') return b.status === 'confirmed' && d && d <= now;
    if (activeTab === 'cancelled') return ['cancelled', 'refunded'].includes(b.status);
    return true;
  });

  const counts = {
    all: bookings.length,
    upcoming: bookings.filter(b => { const d = dep(b); return ['pending', 'confirmed'].includes(b.status) && d && d > now; }).length,
    past: bookings.filter(b => { const d = dep(b); return b.status === 'confirmed' && d && d <= now; }).length,
    cancelled: bookings.filter(b => ['cancelled', 'refunded'].includes(b.status)).length,
  };

  const handleCancel = async (b) => {
    if (!window.confirm('Cancel this booking?')) return;
    try {
      await cancelBooking(b.id);
      setBookings(prev => prev.map(x => x.id === b.id ? { ...x, status: 'cancelled' } : x));
      toast.success('Booking cancelled');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to cancel');
    }
  };

  const handleRefund = async (b) => {
    if (!window.confirm('Request a refund for this booking?')) return;
    try {
      await requestRefund(b.id);
      setBookings(prev => prev.map(x => x.id === b.id ? { ...x, status: 'refunded' } : x));
      toast.success('Refund processed');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to process refund');
    }
  };

  if (loading) return (
    <div className="page">
      <div className="loading-spinner"><div className="spinner" /><span>Loading your bookings...</span></div>
    </div>
  );

  return (
    <div className="page">
      <div className="container" style={{ maxWidth: 860 }}>
        {/* Header */}
        <div className="flex-between mb-5">
          <div>
            <h1 className="page-title" style={{ margin: 0 }}>My Bookings</h1>
            <p className="page-subtitle">{bookings.length} booking{bookings.length !== 1 ? 's' : ''} total</p>
          </div>
          <Link to="/" className="btn btn-primary">+ Book New Ticket</Link>
        </div>

        {/* Tabs */}
        <div className="tab-nav mb-5">
          {TABS.map(t => (
            <button
              key={t.key}
              className={`tab-btn ${activeTab === t.key ? 'active' : ''}`}
              onClick={() => setActiveTab(t.key)}
            >
              {t.label}
              <span style={{
                marginLeft: '0.4rem',
                background: activeTab === t.key ? 'var(--brand-100)' : 'var(--neutral-100)',
                color: activeTab === t.key ? 'var(--brand-700)' : 'var(--neutral-500)',
                borderRadius: '9999px',
                padding: '0.1rem 0.45rem',
                fontSize: '0.72rem',
                fontWeight: 700,
              }}>
                {counts[t.key]}
              </span>
            </button>
          ))}
        </div>

        {/* Empty State */}
        {filtered.length === 0 && (
          <div className="empty-state">
            <div className="empty-state-icon">🎟️</div>
            <div className="empty-state-title">
              {activeTab === 'upcoming' ? 'No upcoming trips' :
               activeTab === 'cancelled' ? 'No cancelled bookings' :
               activeTab === 'past' ? 'No past trips' : 'No bookings yet'}
            </div>
            <div className="empty-state-desc">
              {activeTab === 'all' ? 'Search for buses and book your first ticket!' :
               activeTab === 'upcoming' ? 'Book a trip to see it here.' : ''}
            </div>
            <Link to="/" className="btn btn-primary" style={{ marginTop: '1rem' }}>Search Buses</Link>
          </div>
        )}

        {/* Booking Cards */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {filtered.map(b => {
            const info = b.schedule_info || {};
            return (
              <div key={b.id} className="booking-card">
                {/* Header */}
                <div className="booking-card-header">
                  <div>
                    <div className="booking-card-route">
                      {info.source || '—'} → {info.destination || '—'}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--neutral-400)', marginTop: 2, fontFamily: 'var(--font-mono)' }}>
                      {b.booking_id}
                    </div>
                  </div>
                  <StatusBadge status={b.status} />
                </div>

                {/* Body */}
                <div className="booking-card-body">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
                    {/* Journey times */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                      <div>
                        <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--neutral-900)', letterSpacing: '-0.03em' }}>
                          {info.departure_time ? fmtTime(info.departure_time) : '—'}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--neutral-500)' }}>{info.source}</div>
                      </div>
                      <div style={{ color: 'var(--neutral-300)', fontSize: '1.2rem' }}>→</div>
                      <div>
                        <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--neutral-900)', letterSpacing: '-0.03em' }}>
                          {info.arrival_time ? fmtTime(info.arrival_time) : '—'}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--neutral-500)' }}>{info.destination}</div>
                      </div>
                    </div>

                    {/* Fare */}
                    <div className="booking-fare">₹{b.total_fare}</div>
                  </div>

                  <div className="booking-card-meta">
                    {info.departure_time && (
                      <span className="booking-card-meta-item">📅 {fmtDT(info.departure_time)}</span>
                    )}
                    {info.bus_name && (
                      <span className="booking-card-meta-item">🚌 {info.bus_name}</span>
                    )}
                    {b.seats?.length > 0 && (
                      <span className="booking-card-meta-item">💺 Seats: <strong>{b.seats.map(s => s.seat_number).join(', ')}</strong></span>
                    )}
                    {b.passenger_name && (
                      <span className="booking-card-meta-item">👤 {b.passenger_name}</span>
                    )}
                  </div>
                </div>

                {/* Footer */}
                <div className="booking-card-footer">
                  <div className="action-btns">
                    <Link to={`/ticket/${b.id}`} className="btn btn-outline btn-sm">View Ticket</Link>
                    {['pending', 'confirmed'].includes(b.status) && (
                      <button className="btn btn-danger btn-sm" onClick={() => handleCancel(b)}>Cancel</button>
                    )}
                    {b.status === 'pending' && (
                      <button
                        className="btn btn-success btn-sm"
                        onClick={() => navigate(`/booking/${b.id}/payment`, {
                          state: {
                            booking: b,
                            schedule: info.departure_time ? {
                              source_city: info.source,
                              destination_city: info.destination,
                              departure_time: info.departure_time,
                              arrival_time: info.arrival_time,
                              bus_name: info.bus_name,
                              fare: info.fare,
                            } : null,
                          }
                        })}
                      >
                        Pay Now
                      </button>
                    )}
                    {b.status === 'cancelled' && (
                      <button className="btn btn-secondary btn-sm" onClick={() => handleRefund(b)}>Request Refund</button>
                    )}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--neutral-400)' }}>
                    Booked {b.created_at ? new Date(b.created_at).toLocaleDateString('en-IN') : ''}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default MyBookings;