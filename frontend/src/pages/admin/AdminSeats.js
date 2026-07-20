import React, { useState, useEffect, useCallback } from 'react';
import { AdminSidebar } from './AdminDashboard';
import { getAllSchedules } from '../../api/schedules';
import { getAdminSeatStatus, overrideSeats } from '../../api/bookings';
import toast from 'react-hot-toast';

const formatDateTime = (dt) => dt ? new Date(dt).toLocaleString('en-IN', {
  day: 'numeric', month: 'short', year: 'numeric',
  hour: '2-digit', minute: '2-digit', hour12: true
}) : '-';

const AdminSeats = () => {
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSchedule, setSelectedSchedule] = useState(null);
  const [seatStatus, setSeatStatus] = useState(null);
  const [loadingSeat, setLoadingSeat] = useState(false);
  const [overrideValue, setOverrideValue] = useState('');
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  const loadSchedules = useCallback(() => {
    setLoading(true);
    getAllSchedules()
      .then(d => setSchedules(d.results || d))
      .catch(() => toast.error('Failed to load schedules'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { loadSchedules(); }, [loadSchedules]);

  const handleSelectSchedule = async (schedule) => {
    setSelectedSchedule(schedule);
    setOverrideValue(schedule.available_seats || '');
    setSeatStatus(null);
    setLoadingSeat(true);
    try {
      const data = await getAdminSeatStatus(schedule.id);
      setSeatStatus(data);
      setOverrideValue(data.available_seats);
    } catch {
      toast.error('Failed to load seat details');
    } finally {
      setLoadingSeat(false);
    }
  };

  const handleOverride = async (e) => {
    e.preventDefault();
    if (!selectedSchedule) return;
    setSaving(true);
    try {
      const res = await overrideSeats(selectedSchedule.id, parseInt(overrideValue));
      setSeatStatus(prev => ({ ...prev, available_seats: res.available_seats }));
      setSchedules(prev => prev.map(s =>
        s.id === selectedSchedule.id ? { ...s, available_seats: res.available_seats } : s
      ));
      toast.success(`Seat availability updated to ${res.available_seats}`);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to update seats');
    } finally {
      setSaving(false);
    }
  };

  const filteredSchedules = schedules.filter(s => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      s.source_city?.toLowerCase().includes(q) ||
      s.destination_city?.toLowerCase().includes(q) ||
      s.bus_name?.toLowerCase().includes(q) ||
      s.bus_number?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="admin-layout">
      <AdminSidebar />
      <div className="admin-content">
        <h1 className="page-title">Seat Inventory Control</h1>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr', gap: '1.5rem' }}>
          {/* Schedule List */}
          <div>
            <div className="card" style={{ marginBottom: '1rem' }}>
              <input
                className="form-control"
                placeholder="Search schedules..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>

            {loading ? (
              <div className="loading">Loading schedules...</div>
            ) : (
              <div className="card" style={{ padding: 0 }}>
                {filteredSchedules.map(s => (
                  <div
                    key={s.id}
                    onClick={() => handleSelectSchedule(s)}
                    style={{
                      padding: '0.9rem 1.2rem',
                      borderBottom: '1px solid #f1f5f9',
                      cursor: 'pointer',
                      background: selectedSchedule?.id === s.id ? '#eff6ff' : 'white',
                      borderLeft: selectedSchedule?.id === s.id ? '3px solid #1e40af' : '3px solid transparent',
                    }}
                  >
                    <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                      {s.source_city} → {s.destination_city}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '0.2rem' }}>
                      🚌 {s.bus_name} • {s.bus_number}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                      📅 {formatDateTime(s.departure_time)}
                    </div>
                    <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.3rem' }}>
                      <span style={{ fontSize: '0.78rem' }}>
                        💺 Available: <strong style={{ color: s.available_seats > 0 ? '#16a34a' : '#dc2626' }}>
                          {s.available_seats}
                        </strong>
                      </span>
                      <span className={`badge badge-${s.status === 'scheduled' ? 'info' : 'secondary'}`}
                        style={{ fontSize: '0.7rem' }}>
                        {s.status}
                      </span>
                    </div>
                  </div>
                ))}
                {filteredSchedules.length === 0 && (
                  <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>
                    No schedules found
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Seat Detail Panel */}
          <div>
            {!selectedSchedule ? (
              <div className="card" style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>
                <div style={{ fontSize: '3rem', marginBottom: '0.75rem' }}>💺</div>
                <p>Select a schedule to view and manage seat inventory</p>
              </div>
            ) : loadingSeat ? (
              <div className="loading">Loading seat data...</div>
            ) : seatStatus ? (
              <>
                {/* Summary */}
                <div className="card mb-2">
                  <h3 style={{ marginBottom: '1rem', fontWeight: 700 }}>
                    {seatStatus.route}
                  </h3>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                    <div className="stat-card" style={{ padding: '0.75rem' }}>
                      <div className="stat-value" style={{ color: '#1e40af', fontSize: '1.5rem' }}>
                        {seatStatus.total_seats}
                      </div>
                      <div className="stat-label">Total Seats</div>
                    </div>
                    <div className="stat-card" style={{ padding: '0.75rem' }}>
                      <div className="stat-value" style={{
                        color: seatStatus.available_seats > 0 ? '#16a34a' : '#dc2626',
                        fontSize: '1.5rem'
                      }}>
                        {seatStatus.available_seats}
                      </div>
                      <div className="stat-label">Available</div>
                    </div>
                    <div className="stat-card" style={{ padding: '0.75rem' }}>
                      <div className="stat-value" style={{ color: '#7c3aed', fontSize: '1.5rem' }}>
                        {seatStatus.total_seats - seatStatus.available_seats}
                      </div>
                      <div className="stat-label">Booked</div>
                    </div>
                    <div className="stat-card" style={{ padding: '0.75rem' }}>
                      <div className="stat-value" style={{ color: '#0891b2', fontSize: '1.5rem' }}>
                        {seatStatus.booked_seat_details?.length || 0}
                      </div>
                      <div className="stat-label">Active Bookings</div>
                    </div>
                  </div>

                  {/* Override form */}
                  <div style={{ background: '#fef9c3', borderRadius: 8, padding: '1rem', border: '1px solid #fde68a' }}>
                    <h4 style={{ marginBottom: '0.5rem', color: '#92400e' }}>⚠️ Override Seat Availability</h4>
                    <p style={{ fontSize: '0.8rem', color: '#78350f', marginBottom: '0.75rem' }}>
                      Manually set the number of available seats for this schedule.
                    </p>
                    <form onSubmit={handleOverride} style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-end' }}>
                      <div style={{ flex: 1 }}>
                        <label className="form-label" style={{ fontSize: '0.8rem' }}>
                          Available Seats (0 – {seatStatus.total_seats})
                        </label>
                        <input
                          type="number"
                          className="form-control"
                          min={0}
                          max={seatStatus.total_seats}
                          value={overrideValue}
                          onChange={e => setOverrideValue(e.target.value)}
                          required
                        />
                      </div>
                      <button type="submit" className="btn btn-warning" disabled={saving}
                        style={{ whiteSpace: 'nowrap' }}>
                        {saving ? 'Saving...' : 'Apply Override'}
                      </button>
                    </form>
                  </div>
                </div>

                {/* Booked Seats Table */}
                <div className="card">
                  <h4 style={{ marginBottom: '1rem', fontWeight: 700 }}>Booked Seats</h4>
                  {seatStatus.booked_seat_details?.length === 0 ? (
                    <p style={{ color: '#64748b', textAlign: 'center', padding: '1rem' }}>
                      No seats currently booked
                    </p>
                  ) : (
                    <div className="table-wrapper">
                      <table>
                        <thead>
                          <tr>
                            <th>Seat</th>
                            <th>Passenger</th>
                            <th>Booking ID</th>
                            <th>Status</th>
                            <th>Fare</th>
                          </tr>
                        </thead>
                        <tbody>
                          {seatStatus.booked_seat_details?.map((seat, i) => (
                            <tr key={i}>
                              <td><strong>{seat.seat_number}</strong></td>
                              <td>{seat.passenger}</td>
                              <td style={{ fontSize: '0.75rem', fontFamily: 'monospace' }}>
                                {seat.booking_id?.slice(0, 8)}...
                              </td>
                              <td>
                                <span className={`badge badge-${seat.status === 'confirmed' ? 'success' : 'warning'}`}>
                                  {seat.status}
                                </span>
                              </td>
                              <td>₹{seat.fare}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminSeats;