import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { searchSchedules, getCities } from '../api/schedules';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const formatTime = (dt) => new Date(dt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
const formatDate = (dt) => new Date(dt).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
const getDuration = (dep, arr) => {
  const mins = Math.round((new Date(arr) - new Date(dep)) / 60000);
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
};

const SearchResults = () => {
  const [params] = useSearchParams();
  const [schedules, setSchedules] = useState([]);
  const [cities, setCities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    source: params.get('source') || '',
    destination: params.get('destination') || '',
    date: params.get('date') || '',
  });
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    getCities().then(d => setCities(d.results || d)).catch(() => {});
  }, []);

  useEffect(() => {
    const source = params.get('source');
    const destination = params.get('destination');
    const date = params.get('date');
    if (source && destination && date) {
      setLoading(true);
      searchSchedules({ source, destination, date })
        .then(d => setSchedules(d.results || d))
        .catch(() => toast.error('Failed to load schedules'))
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [params]);

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(`/search?${new URLSearchParams(form).toString()}`);
  };

  const handleBook = (schedule) => {
    if (!user) {
      toast.error('Please login to book a ticket');
      navigate('/login');
      return;
    }
    navigate(`/schedule/${schedule.id}/seats`, { state: { schedule } });
  };

  const srcCity = cities.find(c => String(c.id) === String(params.get('source')));
  const dstCity = cities.find(c => String(c.id) === String(params.get('destination')));
  const routeLabel = srcCity && dstCity ? `${srcCity.name} → ${dstCity.name}` : 'Search Results';

  return (
    <div className="page">
      <div className="container">
        {/* Header */}
        <div className="flex-between mb-4">
          <div>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/')} style={{ marginBottom: '0.5rem', paddingLeft: 0 }}>
              ← Back
            </button>
            <h1 className="page-title" style={{ margin: 0 }}>
              {loading ? 'Searching...' : `${schedules.length} Bus${schedules.length !== 1 ? 'es' : ''} Found`}
            </h1>
            {!loading && (
              <p className="page-subtitle">{routeLabel} • {params.get('date')}</p>
            )}
          </div>
        </div>

        {/* Search Filters */}
        <div className="card mb-4" style={{ padding: '1rem 1.25rem' }}>
          <form onSubmit={handleSearch}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: '0.75rem', alignItems: 'flex-end' }}>
              <div>
                <label className="form-label">From</label>
                <select className="form-control" value={form.source}
                  onChange={e => setForm({ ...form, source: e.target.value })}>
                  <option value="">Select City</option>
                  {cities.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="form-label">To</label>
                <select className="form-control" value={form.destination}
                  onChange={e => setForm({ ...form, destination: e.target.value })}>
                  <option value="">Select City</option>
                  {cities.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="form-label">Date</label>
                <input type="date" className="form-control" value={form.date}
                  onChange={e => setForm({ ...form, date: e.target.value })} />
              </div>
              <button type="submit" className="btn btn-primary">Search</button>
            </div>
          </form>
        </div>

        {/* Loading */}
        {loading && (
          <div className="loading-spinner">
            <div className="spinner" />
            <span>Searching for buses...</span>
          </div>
        )}

        {/* Empty state */}
        {!loading && schedules.length === 0 && (
          <div className="empty-state">
            <div className="empty-state-icon">🚌</div>
            <div className="empty-state-title">No buses found</div>
            <div className="empty-state-desc">Try a different route or travel date</div>
            <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => navigate('/')}>
              Try New Search
            </button>
          </div>
        )}

        {/* Results */}
        <div className="schedule-list">
          {schedules.map(s => (
            <div key={s.id} className="schedule-card">
              {/* Departure */}
              <div>
                <div className="schedule-time">{formatTime(s.departure_time)}</div>
                <div className="schedule-time-label">{formatDate(s.departure_time)}</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--neutral-600)', marginTop: '0.25rem', fontWeight: 600 }}>
                  {srcCity?.name || ''}
                </div>
              </div>

              {/* Duration */}
              <div className="schedule-duration">
                <div className="schedule-duration-line" />
                <div className="schedule-duration-text">
                  {s.arrival_time ? getDuration(s.departure_time, s.arrival_time) : '—'}
                </div>
                {s.bus_type && (
                  <span className="badge badge-info" style={{ fontSize: '0.65rem' }}>{s.bus_type}</span>
                )}
              </div>

              {/* Arrival */}
              <div>
                <div className="schedule-time">{s.arrival_time ? formatTime(s.arrival_time) : '—'}</div>
                <div className="schedule-time-label">{s.arrival_time ? formatDate(s.arrival_time) : ''}</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--neutral-600)', marginTop: '0.25rem', fontWeight: 600 }}>
                  {dstCity?.name || ''}
                </div>
              </div>

              {/* Bus info */}
              <div style={{ borderLeft: '1.5px solid var(--neutral-100)', paddingLeft: '1.25rem' }}>
                <div className="schedule-bus-name">{s.bus_name || s.bus_number}</div>
                <div className={`schedule-seats ${s.available_seats <= 5 ? 'schedule-seats-low' : ''} ${s.available_seats === 0 ? 'schedule-seats-none' : ''}`}>
                  {s.available_seats === 0 ? 'Sold out' : `${s.available_seats} seats left`}
                </div>
                {s.amenities?.length > 0 && (
                  <div style={{ marginTop: '0.4rem', display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
                    {s.amenities.slice(0, 3).map(a => (
                      <span key={a} className="badge badge-secondary" style={{ fontSize: '0.65rem' }}>{a}</span>
                    ))}
                  </div>
                )}
              </div>

              {/* Fare + Book */}
              <div style={{ textAlign: 'right' }}>
                <div className="schedule-fare">₹{s.fare}</div>
                <div className="schedule-fare-label">per seat</div>
                <button
                  className="btn btn-primary btn-sm"
                  style={{ marginTop: '0.75rem' }}
                  onClick={() => handleBook(s)}
                  disabled={!s.is_available || s.available_seats === 0}
                >
                  {s.available_seats === 0 ? 'Sold Out' : 'Select Seats →'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default SearchResults;