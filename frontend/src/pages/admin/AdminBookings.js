import React, { useState, useEffect, useCallback } from 'react';
import { getAllBookings, cancelBooking } from '../../api/bookings';
import { AdminSidebar } from './AdminDashboard';
import toast from 'react-hot-toast';

const formatDateTime = (dt) => dt ? new Date(dt).toLocaleString('en-IN', {
  day: 'numeric', month: 'short', year: 'numeric',
  hour: '2-digit', minute: '2-digit', hour12: true
}) : '-';

const today = () => new Date().toISOString().slice(0, 10);
const daysAgo = (n) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);

const AdminBookings = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFrom, setDateFrom] = useState(daysAgo(30));
  const [dateTo, setDateTo] = useState(today());
  const [search, setSearch] = useState('');

  const loadBookings = useCallback(() => {
    setLoading(true);
    const params = { page_size: 500 };
    if (statusFilter) params.status = statusFilter;
    if (dateFrom) params.date_from = dateFrom;
    if (dateTo) params.date_to = dateTo;
    getAllBookings(params)
      .then(d => setBookings(d.results || d))
      .catch(() => toast.error('Failed to load bookings'))
      .finally(() => setLoading(false));
  }, [statusFilter, dateFrom, dateTo]);

  useEffect(() => { loadBookings(); }, [loadBookings]);

  const filtered = bookings.filter(b => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      b.passenger_name?.toLowerCase().includes(q) ||
      b.passenger_email?.toLowerCase().includes(q) ||
      b.booking_id?.toLowerCase().includes(q) ||
      b.schedule_info?.source?.toLowerCase().includes(q) ||
      b.schedule_info?.destination?.toLowerCase().includes(q)
    );
  });

  const handleCancel = async (id) => {
    if (!window.confirm('Cancel this booking?')) return;
    try {
      await cancelBooking(id);
      toast.success('Booking cancelled');
      loadBookings();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to cancel');
    }
  };

  return (
    <div className="admin-layout">
      <AdminSidebar />
      <div className="admin-content">
        <div className="flex-between mb-3">
          <h1 className="page-title" style={{ margin: 0 }}>All Bookings</h1>
          <span style={{ color: '#64748b', fontSize: '0.85rem' }}>
            {filtered.length} booking{filtered.length !== 1 ? 's' : ''} found
          </span>
        </div>

        {/* Filters */}
        <div className="card mb-3" style={{ padding: '1rem 1.5rem' }}>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <div className="form-group" style={{ marginBottom: 0, maxWidth: 210 }}>
              <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Search</label>
              <input
                className="form-control"
                style={{ fontSize: '0.85rem', padding: '0.45rem 0.75rem' }}
                placeholder="Name, email, booking ID..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Status</label>
              <select className="form-control" style={{ fontSize: '0.85rem', padding: '0.45rem 0.75rem', minWidth: 130 }} value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                <option value="">All Status</option>
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
                <option value="cancelled">Cancelled</option>
                <option value="refunded">Refunded</option>
              </select>
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>From</label>
              <input type="date" className="form-control" style={{ fontSize: '0.85rem', padding: '0.45rem 0.75rem' }} value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>To</label>
              <input type="date" className="form-control" style={{ fontSize: '0.85rem', padding: '0.45rem 0.75rem' }} value={dateTo} onChange={e => setDateTo(e.target.value)} />
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button className="btn btn-primary btn-sm" onClick={loadBookings}>🔍 Apply</button>
              <button className="btn btn-outline btn-sm" onClick={() => {
                setStatusFilter(''); setDateFrom(daysAgo(30)); setDateTo(today()); setSearch('');
              }}>✕ Clear</button>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="loading">Loading bookings...</div>
        ) : (
          <div className="card">
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Booking ID</th>
                    <th>Passenger</th>
                    <th>Phone</th>
                    <th>Route</th>
                    <th>Departure</th>
                    <th>Booked On</th>
                    <th>Seats</th>
                    <th>Fare</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(b => (
                    <tr key={b.id}>
                      <td style={{ fontSize: '0.75rem', fontFamily: 'monospace' }}>
                        {b.booking_id?.slice(0, 8)}...
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{b.passenger_name}</div>
                        <div style={{ fontSize: '0.8rem', color: '#64748b' }}>{b.passenger_email}</div>
                      </td>
                      <td>{b.passenger_phone}</td>
                      <td>{b.schedule_info?.source} → {b.schedule_info?.destination}</td>
                      <td style={{ fontSize: '0.85rem' }}>
                        {formatDateTime(b.schedule_info?.departure_time)}
                      </td>
                      <td style={{ fontSize: '0.8rem', color: '#64748b' }}>
                        {formatDateTime(b.created_at)}
                      </td>
                      <td>{b.seats?.map(s => s.seat_number).join(', ')}</td>
                      <td style={{ fontWeight: 700 }}>₹{b.total_fare}</td>
                      <td>
                        <span className={`badge badge-${
                          b.status === 'confirmed' ? 'success' :
                          b.status === 'pending' ? 'warning' :
                          b.status === 'cancelled' ? 'danger' : 'secondary'
                        }`}>{b.status}</span>
                      </td>
                      <td>
                        {['pending', 'confirmed'].includes(b.status) && (
                          <button className="btn btn-danger btn-sm" onClick={() => handleCancel(b.id)}>
                            Cancel
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan="10" style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
                        No bookings found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminBookings;