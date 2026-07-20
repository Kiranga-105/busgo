import React, { useState, useEffect, useCallback } from 'react';
import { AdminSidebar } from './AdminDashboard';
import { getAnalytics, exportBookings } from '../../api/bookings';
import toast from 'react-hot-toast';

const StatCard = ({ label, value, color, sub }) => (
  <div className="stat-card">
    <div className="stat-value" style={{ color, fontSize: '1.6rem' }}>{value}</div>
    <div className="stat-label">{label}</div>
    {sub && <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '0.2rem' }}>{sub}</div>}
  </div>
);

const SimpleBarChart = ({ data, keyField, valueField, label, color = '#1e40af' }) => {
  if (!data || data.length === 0) return (
    <div style={{ textAlign: 'center', padding: '2rem', color: '#94a3b8' }}>No data</div>
  );
  const max = Math.max(...data.map(d => d[valueField] || 0));
  return (
    <div style={{ overflowX: 'auto' }}>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: '4px', minHeight: 120, minWidth: data.length * 36 }}>
        {data.map((d, i) => {
          const height = max > 0 ? Math.round((d[valueField] / max) * 100) : 0;
          return (
            <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
              <div style={{ fontSize: '0.6rem', color: '#64748b' }}>
                {typeof d[valueField] === 'number' ? (valueField === 'revenue' || valueField === 'total' ? `₹${Math.round(d[valueField])}` : d[valueField]) : 0}
              </div>
              <div style={{
                width: '100%', background: color, borderRadius: '3px 3px 0 0',
                height: `${Math.max(height, 2)}px`, minHeight: 2,
                transition: 'height 0.3s',
              }} title={`${d[keyField]}: ${d[valueField]}`} />
              <div style={{ fontSize: '0.55rem', color: '#94a3b8', textAlign: 'center', maxWidth: 40, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {String(d[keyField]).slice(-5)}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const AdminAnalytics = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState(30);
  const [exporting, setExporting] = useState(false);
  const [exportFilters, setExportFilters] = useState({
    status: '', date_from: '', date_to: '', format: 'csv'
  });

  const loadAnalytics = useCallback(() => {
    setLoading(true);
    getAnalytics(days)
      .then(setData)
      .catch(() => toast.error('Failed to load analytics'))
      .finally(() => setLoading(false));
  }, [days]);

  useEffect(() => { loadAnalytics(); }, [loadAnalytics]);

  const handleExport = async () => {
    setExporting(true);
    try {
      const params = {};
      if (exportFilters.status) params.status = exportFilters.status;
      if (exportFilters.date_from) params.date_from = exportFilters.date_from;
      if (exportFilters.date_to) params.date_to = exportFilters.date_to;
      params.format = exportFilters.format;

      const res = await exportBookings(params);

      if (exportFilters.format === 'json') {
        const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'bookings_export.json';
        a.click();
        URL.revokeObjectURL(url);
      } else {
        const url = URL.createObjectURL(res.data);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'bookings_export.csv';
        a.click();
        URL.revokeObjectURL(url);
      }
      toast.success('Export downloaded successfully');
    } catch {
      toast.error('Export failed');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="admin-layout">
      <AdminSidebar />
      <div className="admin-content">
        <div className="flex-between mb-3">
          <h1 className="page-title" style={{ margin: 0 }}>Reports & Analytics</h1>
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <label style={{ fontSize: '0.85rem', color: '#64748b' }}>Period:</label>
            <select className="form-control" style={{ width: 120 }} value={days}
              onChange={e => setDays(Number(e.target.value))}>
              <option value={7}>Last 7 days</option>
              <option value={30}>Last 30 days</option>
              <option value={60}>Last 60 days</option>
              <option value={90}>Last 90 days</option>
            </select>
            <button className="btn btn-outline" onClick={loadAnalytics} disabled={loading}>
              {loading ? 'Loading...' : '🔄 Refresh'}
            </button>
          </div>
        </div>

        {loading ? (
          <div className="loading">Loading analytics...</div>
        ) : data ? (
          <>
            {/* Overview Stats */}
            <div className="stats-grid" style={{ marginBottom: '1.5rem' }}>
              <StatCard label="Total Bookings" value={data.overview.total_bookings} color="#1e40af" />
              <StatCard label="Confirmed" value={data.overview.confirmed_bookings} color="#16a34a"
                sub={`${data.overview.total_bookings > 0 ? Math.round(data.overview.confirmed_bookings / data.overview.total_bookings * 100) : 0}% of total`} />
              <StatCard label="Cancelled" value={data.overview.cancelled_bookings} color="#dc2626" />
              <StatCard label="Refunded" value={data.overview.refunded_bookings} color="#7c3aed" />
              <StatCard label="Total Revenue"
                value={`₹${data.overview.total_revenue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`}
                color="#0891b2"
                sub={`₹${Math.round(data.overview.period_revenue).toLocaleString('en-IN')} in period`} />
              <StatCard label="Total Users" value={data.overview.total_users} color="#ca8a04"
                sub={`+${data.overview.new_users_period} new in period`} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
              {/* Daily Bookings Chart */}
              <div className="card">
                <h3 className="card-title" style={{ marginBottom: '1rem' }}>Daily Bookings (Last {days} days)</h3>
                <SimpleBarChart
                  data={data.daily_bookings}
                  keyField="date"
                  valueField="count"
                  color="#1e40af"
                />
              </div>

              {/* Daily Revenue Chart */}
              <div className="card">
                <h3 className="card-title" style={{ marginBottom: '1rem' }}>Daily Revenue (Last {days} days)</h3>
                <SimpleBarChart
                  data={data.daily_bookings}
                  keyField="date"
                  valueField="revenue"
                  color="#16a34a"
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
              {/* Top Routes */}
              <div className="card">
                <h3 className="card-title" style={{ marginBottom: '1rem' }}>Top Routes</h3>
                {data.top_routes.length === 0 ? (
                  <p style={{ color: '#64748b', textAlign: 'center' }}>No data yet</p>
                ) : (
                  <div className="table-wrapper">
                    <table>
                      <thead>
                        <tr><th>Route</th><th>Bookings</th><th>Revenue</th></tr>
                      </thead>
                      <tbody>
                        {data.top_routes.map((r, i) => (
                          <tr key={i}>
                            <td style={{ fontWeight: 600 }}>{r.source} → {r.destination}</td>
                            <td>{r.bookings}</td>
                            <td>₹{r.revenue.toLocaleString('en-IN')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Payment Methods */}
              <div className="card">
                <h3 className="card-title" style={{ marginBottom: '1rem' }}>Payment Methods</h3>
                {data.payment_methods.length === 0 ? (
                  <p style={{ color: '#64748b', textAlign: 'center' }}>No payment data</p>
                ) : (
                  <div className="table-wrapper">
                    <table>
                      <thead>
                        <tr><th>Method</th><th>Transactions</th><th>Total</th></tr>
                      </thead>
                      <tbody>
                        {data.payment_methods.map((p, i) => (
                          <tr key={i}>
                            <td style={{ fontWeight: 600, textTransform: 'capitalize' }}>{p.method}</td>
                            <td>{p.count}</td>
                            <td>₹{p.total.toLocaleString('en-IN')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            {/* Monthly Revenue */}
            {data.monthly_revenue.length > 0 && (
              <div className="card" style={{ marginBottom: '1.5rem' }}>
                <h3 className="card-title" style={{ marginBottom: '1rem' }}>Monthly Revenue Trend</h3>
                <SimpleBarChart
                  data={data.monthly_revenue}
                  keyField="month"
                  valueField="total"
                  color="#7c3aed"
                />
              </div>
            )}

            {/* Recent Bookings */}
            <div className="card" style={{ marginBottom: '1.5rem' }}>
              <h3 className="card-title" style={{ marginBottom: '1rem' }}>Recent Bookings</h3>
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Booking ID</th><th>Passenger</th><th>Route</th>
                      <th>Fare</th><th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recent_bookings.map(b => (
                      <tr key={b.id}>
                        <td style={{ fontSize: '0.75rem', fontFamily: 'monospace' }}>
                          {b.booking_id?.slice(0, 8)}...
                        </td>
                        <td>{b.passenger_name}</td>
                        <td>{b.schedule_info?.source} → {b.schedule_info?.destination}</td>
                        <td>₹{b.total_fare}</td>
                        <td>
                          <span className={`badge badge-${
                            b.status === 'confirmed' ? 'success' :
                            b.status === 'pending' ? 'warning' :
                            b.status === 'cancelled' ? 'danger' : 'secondary'
                          }`}>{b.status}</span>
                        </td>
                      </tr>
                    ))}
                    {data.recent_bookings.length === 0 && (
                      <tr>
                        <td colSpan="5" style={{ textAlign: 'center', color: '#64748b' }}>No bookings yet</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Export Section */}
            <div className="card">
              <h3 className="card-title" style={{ marginBottom: '1rem' }}>📥 Export Bookings</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr auto', gap: '1rem', alignItems: 'flex-end' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Status Filter</label>
                  <select className="form-control" value={exportFilters.status}
                    onChange={e => setExportFilters(p => ({ ...p, status: e.target.value }))}>
                    <option value="">All</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="cancelled">Cancelled</option>
                    <option value="pending">Pending</option>
                    <option value="refunded">Refunded</option>
                  </select>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">From Date</label>
                  <input type="date" className="form-control" value={exportFilters.date_from}
                    onChange={e => setExportFilters(p => ({ ...p, date_from: e.target.value }))} />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">To Date</label>
                  <input type="date" className="form-control" value={exportFilters.date_to}
                    onChange={e => setExportFilters(p => ({ ...p, date_to: e.target.value }))} />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Format</label>
                  <select className="form-control" value={exportFilters.format}
                    onChange={e => setExportFilters(p => ({ ...p, format: e.target.value }))}>
                    <option value="csv">CSV</option>
                    <option value="json">JSON</option>
                  </select>
                </div>
                <button className="btn btn-primary" onClick={handleExport} disabled={exporting}>
                  {exporting ? 'Exporting...' : `📥 Export ${exportFilters.format.toUpperCase()}`}
                </button>
              </div>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
};

export default AdminAnalytics;