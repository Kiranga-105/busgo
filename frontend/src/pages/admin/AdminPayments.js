import React, { useState, useEffect } from 'react';
import { AdminSidebar } from './AdminDashboard';
import { getAllPayments } from '../../api/bookings';
import toast from 'react-hot-toast';

const formatDateTime = (dt) =>
  new Date(dt).toLocaleString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: true,
  });

const STATUS_COLORS = {
  success: 'badge-success',
  pending: 'badge-warning',
  failed: 'badge-danger',
  refunded: 'badge-secondary',
};

const METHOD_LABELS = {
  upi: '📱 UPI',
  card: '💳 Card',
  wallet: '👛 Wallet',
  net_banking: '🏦 Net Banking',
  mock: '🧪 Mock',
};

const today = () => new Date().toISOString().slice(0, 10);
const daysAgo = (n) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);

const AdminPayments = () => {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFrom, setDateFrom] = useState(daysAgo(30));
  const [dateTo, setDateTo] = useState(today());
  const [search, setSearch] = useState('');

  const fetchPayments = async () => {
    setLoading(true);
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      if (dateFrom) params.date_from = dateFrom;
      if (dateTo) params.date_to = dateTo;
      const data = await getAllPayments(params);
      setPayments(data.results || data);
    } catch {
      toast.error('Failed to load payments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, dateFrom, dateTo]);

  const filtered = payments.filter(p => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      p.transaction_id?.toLowerCase().includes(q) ||
      p.booking?.toString().includes(q) ||
      p.payment_method?.toLowerCase().includes(q)
    );
  });

  const totalRevenue = payments
    .filter(p => p.status === 'success')
    .reduce((sum, p) => sum + parseFloat(p.amount || 0), 0);

  return (
    <div className="admin-layout">
      <AdminSidebar />
      <div className="admin-content">
        <div className="flex-between mb-3">
          <h1 className="page-title" style={{ margin: 0 }}>Payment Logs</h1>
          <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: '0.5rem 1rem' }}>
            <span style={{ fontWeight: 700, color: '#16a34a', fontSize: '1.1rem' }}>
              Total Revenue: ₹{totalRevenue.toFixed(2)}
            </span>
          </div>
        </div>

        {/* Filters */}
        <div className="card mb-3" style={{ padding: '1rem 1.5rem' }}>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <div className="form-group" style={{ marginBottom: 0, maxWidth: 200 }}>
              <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Search</label>
              <input
                className="form-control"
                style={{ fontSize: '0.85rem', padding: '0.45rem 0.75rem' }}
                placeholder="Transaction ID..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Status</label>
              <select className="form-control" style={{ fontSize: '0.85rem', padding: '0.45rem 0.75rem', minWidth: 130 }} value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                <option value="">All Statuses</option>
                <option value="success">Success</option>
                <option value="pending">Pending</option>
                <option value="failed">Failed</option>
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
              <button className="btn btn-primary btn-sm" onClick={fetchPayments}>🔍 Apply</button>
              <button className="btn btn-outline btn-sm" onClick={() => {
                setStatusFilter(''); setDateFrom(daysAgo(30)); setDateTo(today()); setSearch('');
              }}>✕ Clear</button>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="loading">Loading payments...</div>
        ) : (
          <div className="card">
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Transaction ID</th>
                    <th>Booking ID</th>
                    <th>Amount</th>
                    <th>Method</th>
                    <th>Status</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(p => (
                    <tr key={p.id}>
                      <td style={{ fontSize: '0.8rem', fontFamily: 'monospace' }}>
                        {p.transaction_id || '—'}
                      </td>
                      <td style={{ fontSize: '0.8rem' }}>
                        {p.booking_id ? `${p.booking_id.toString().slice(0, 8)}...` : p.booking}
                      </td>
                      <td style={{ fontWeight: 700, color: p.status === 'success' ? '#16a34a' : '#64748b' }}>
                        ₹{parseFloat(p.amount).toFixed(2)}
                      </td>
                      <td>{METHOD_LABELS[p.payment_method] || p.payment_method}</td>
                      <td>
                        <span className={`badge ${STATUS_COLORS[p.status] || 'badge-secondary'}`}>
                          {p.status?.toUpperCase()}
                        </span>
                      </td>
                      <td style={{ fontSize: '0.85rem', color: '#64748b' }}>
                        {p.created_at ? formatDateTime(p.created_at) : '—'}
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan="6" style={{ textAlign: 'center', color: '#64748b', padding: '2rem' }}>
                        No payment records found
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

export default AdminPayments;