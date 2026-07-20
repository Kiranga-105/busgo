import React, { useState, useEffect } from 'react';
import { AdminSidebar } from './AdminDashboard';
import api from '../../api/axios';
import DailyBookingsReport from './DailyBookingsReport';
import RevenueReport from './RevenueReport';
import { fmtINR, S } from './reportUtils';

// ── Tab style ─────────────────────────────────────────────────────────────────
const tabStyle = (active) => ({
  padding: '0.6rem 1.2rem',
  border: 'none',
  cursor: 'pointer',
  fontWeight: 600,
  fontSize: '0.88rem',
  borderRadius: '8px 8px 0 0',
  background: active ? 'white' : 'transparent',
  color: active ? '#1e40af' : '#64748b',
  borderBottom: active ? '3px solid #1e40af' : '3px solid transparent',
  marginBottom: '-2px',
  transition: 'all 0.15s',
  fontFamily: 'inherit',
  whiteSpace: 'nowrap',
});

// ── Route Performance mini-report ─────────────────────────────────────────────
const RoutePerformanceReport = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [days, setDays] = useState(30);

  const load = async (d) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/bookings/admin/analytics/', { params: { days: d } });
      setData(res.data);
    } catch (err) {
      setError(err?.response?.data?.detail || err.message || 'Failed to load route data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(days); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const topRoutes = data?.top_routes || [];
  const maxBookings = topRoutes.length ? Math.max(...topRoutes.map((r) => r.bookings)) : 1;

  return (
    <div>
      {/* Controls */}
      <div className="card" style={{ marginBottom: '1.25rem', padding: 0, overflow: 'hidden' }}>
        <div style={{
          padding: '0.75rem 1.25rem',
          background: 'linear-gradient(135deg, #0891b2 0%, #06b6d4 100%)',
          display: 'flex', alignItems: 'center', gap: '0.5rem',
        }}>
          <span>🗺️</span>
          <strong style={{ color: 'white', fontSize: '0.88rem' }}>Route Performance Filters</strong>
        </div>
        <div style={{ padding: '1rem 1.25rem', display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <div>
            <label style={S.lbl}>Period</label>
            <select
              className="form-control"
              style={{ fontSize: '0.85rem', padding: '0.45rem 2rem 0.45rem 0.75rem', marginTop: 4 }}
              value={days}
              onChange={(e) => { const v = parseInt(e.target.value); setDays(v); load(v); }}
            >
              <option value={7}>Last 7 days</option>
              <option value={14}>Last 14 days</option>
              <option value={30}>Last 30 days</option>
              <option value={60}>Last 60 days</option>
              <option value={90}>Last 90 days</option>
            </select>
          </div>
          <button className="btn btn-outline btn-sm" style={{ marginTop: 20 }} onClick={() => load(days)}>
            🔄 Refresh
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div style={S.errBox}>
          <span>⚠️</span><span>{error}</span>
          <button className="btn btn-outline btn-sm" style={{ marginLeft: 'auto' }} onClick={() => load(days)}>Retry</button>
        </div>
      )}

      {/* Top Routes Table */}
      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <div className="card-header">
          <h3 className="card-title">🏆 Top Routes by Bookings</h3>
        </div>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Source</th>
                <th>Destination</th>
                <th>Bookings</th>
                <th>Revenue</th>
                <th style={{ minWidth: 120 }}>Share</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: '2.5rem', color: '#94a3b8' }}>⏳ Loading...</td></tr>
              ) : topRoutes.length ? (
                topRoutes.map((r, i) => {
                  const pct = maxBookings > 0 ? Math.round((r.bookings / maxBookings) * 100) : 0;
                  const colors = ['#1e40af', '#16a34a', '#f97316', '#7c3aed', '#0891b2'];
                  const color = colors[i % colors.length];
                  return (
                    <tr key={i}>
                      <td>
                        <span style={{
                          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                          width: 24, height: 24, borderRadius: '50%',
                          background: color, color: 'white', fontWeight: 700, fontSize: '0.75rem',
                        }}>
                          {i + 1}
                        </span>
                      </td>
                      <td><strong>{r.source || '—'}</strong></td>
                      <td><strong>{r.destination || '—'}</strong></td>
                      <td>
                        <span style={{ fontWeight: 700, color }}>{r.bookings}</span>
                      </td>
                      <td><strong style={{ color: '#16a34a' }}>{fmtINR(r.revenue)}</strong></td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <div style={{ flex: 1, background: '#e2e8f0', borderRadius: 9999, height: 8, overflow: 'hidden' }}>
                            <div style={{ width: `${pct}%`, height: '100%', background: color, borderRadius: 9999, transition: 'width 0.4s' }} />
                          </div>
                          <span style={{ fontSize: '0.78rem', color: '#64748b', minWidth: 32 }}>{pct}%</span>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8' }}>No route data</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payment Methods */}
      {data?.payment_methods?.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">💳 Payment Methods Overview</h3>
          </div>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Method</th>
                  <th>Transactions</th>
                  <th>Total Revenue</th>
                  <th style={{ minWidth: 140 }}>Share</th>
                </tr>
              </thead>
              <tbody>
                {(() => {
                  const total = data.payment_methods.reduce((s, m) => s + m.count, 0);
                  const maxCount = Math.max(...data.payment_methods.map((m) => m.count));
                  const methodColors = { upi: '#16a34a', card: '#1e40af', wallet: '#f97316', net_banking: '#7c3aed', mock: '#64748b' };
                  return data.payment_methods.map((m, i) => {
                    const pct = total > 0 ? Math.round((m.count / maxCount) * 100) : 0;
                    const sharePct = total > 0 ? Math.round((m.count / total) * 100) : 0;
                    const color = methodColors[m.method] || '#64748b';
                    const label = { upi: 'UPI', card: 'Card', wallet: 'Wallet', net_banking: 'Net Banking', mock: 'Mock' }[m.method] || m.method;
                    return (
                      <tr key={i}>
                        <td>
                          <span style={{ fontWeight: 700, color, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                            <span style={{ width: 8, height: 8, borderRadius: '50%', background: color, display: 'inline-block' }} />
                            {label}
                          </span>
                        </td>
                        <td>{m.count}</td>
                        <td><strong style={{ color: '#16a34a' }}>{fmtINR(m.total)}</strong></td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <div style={{ flex: 1, background: '#e2e8f0', borderRadius: 9999, height: 7, overflow: 'hidden' }}>
                              <div style={{ width: `${pct}%`, height: '100%', background: color, borderRadius: 9999 }} />
                            </div>
                            <span style={{ fontSize: '0.78rem', color: '#64748b', minWidth: 32 }}>{sharePct}%</span>
                          </div>
                        </td>
                      </tr>
                    );
                  });
                })()}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

// ── Booking Status Summary ─────────────────────────────────────────────────────
const BookingStatusReport = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [days, setDays] = useState(30);

  const load = async (d) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/bookings/admin/analytics/', { params: { days: d } });
      setData(res.data);
    } catch (err) {
      setError(err?.response?.data?.detail || err.message || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(days); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const ov = data?.overview || {};
  const daily = data?.daily_bookings || [];
  const monthly = data?.monthly_revenue || [];

  const totalBk = ov.total_bookings || 0;
  const statusItems = [
    { label: 'Confirmed', value: ov.confirmed_bookings || 0, color: '#16a34a' },
    { label: 'Pending',   value: ov.pending_bookings   || 0, color: '#f59e0b' },
    { label: 'Cancelled', value: ov.cancelled_bookings || 0, color: '#dc2626' },
    { label: 'Refunded',  value: ov.refunded_bookings  || 0, color: '#7c3aed' },
  ];

  return (
    <div>
      {/* Controls */}
      <div className="card" style={{ marginBottom: '1.25rem', padding: 0, overflow: 'hidden' }}>
        <div style={{
          padding: '0.75rem 1.25rem',
          background: 'linear-gradient(135deg, #7c3aed 0%, #8b5cf6 100%)',
          display: 'flex', alignItems: 'center', gap: '0.5rem',
        }}>
          <span>📊</span>
          <strong style={{ color: 'white', fontSize: '0.88rem' }}>Summary Report Filters</strong>
        </div>
        <div style={{ padding: '1rem 1.25rem', display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <div>
            <label style={S.lbl}>Period</label>
            <select
              className="form-control"
              style={{ fontSize: '0.85rem', padding: '0.45rem 2rem 0.45rem 0.75rem', marginTop: 4 }}
              value={days}
              onChange={(e) => { const v = parseInt(e.target.value); setDays(v); load(v); }}
            >
              <option value={7}>Last 7 days</option>
              <option value={14}>Last 14 days</option>
              <option value={30}>Last 30 days</option>
              <option value={60}>Last 60 days</option>
              <option value={90}>Last 90 days</option>
            </select>
          </div>
          <button className="btn btn-outline btn-sm" style={{ marginTop: 20 }} onClick={() => load(days)}>
            🔄 Refresh
          </button>
        </div>
      </div>

      {error && (
        <div style={S.errBox}>
          <span>⚠️</span><span>{error}</span>
          <button className="btn btn-outline btn-sm" style={{ marginLeft: 'auto' }} onClick={() => load(days)}>Retry</button>
        </div>
      )}

      {/* Overview KPIs */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '2rem', color: '#94a3b8' }}>⏳ Loading summary...</div>
      ) : data ? (
        <>
          {/* Status breakdown */}
          <div style={{ ...S.kpiGrid, marginBottom: '1.25rem' }}>
            <div style={{ ...S.kpiCard('#64748b') }}>
              <div style={S.kpiVal('#1e293b')}>{ov.total_bookings ?? 0}</div>
              <div style={S.kpiLbl}>Total Bookings (All Time)</div>
            </div>
            {statusItems.map((item) => (
              <div key={item.label} style={S.kpiCard(item.color)}>
                <div style={S.kpiVal(item.color)}>{item.value}</div>
                <div style={S.kpiLbl}>{item.label}</div>
                <div style={S.kpiSub}>
                  {totalBk > 0 ? `${Math.round((item.value / totalBk) * 100)}% of total` : '—'}
                </div>
              </div>
            ))}
            <div style={S.kpiCard('#16a34a')}>
              <div style={S.kpiVal('#16a34a')}>{fmtINR(ov.total_revenue)}</div>
              <div style={S.kpiLbl}>Total Revenue (All Time)</div>
            </div>
            <div style={S.kpiCard('#0891b2')}>
              <div style={S.kpiVal('#0891b2')}>{fmtINR(ov.period_revenue)}</div>
              <div style={S.kpiLbl}>Revenue (Selected Period)</div>
            </div>
            <div style={S.kpiCard('#f97316')}>
              <div style={S.kpiVal('#f97316')}>{ov.total_users ?? 0}</div>
              <div style={S.kpiLbl}>Total Users</div>
              <div style={S.kpiSub}>+{ov.new_users_period ?? 0} this period</div>
            </div>
          </div>

          {/* Status share visualization */}
          <div className="card" style={{ marginBottom: '1.25rem' }}>
            <div className="card-header">
              <h3 className="card-title">Booking Status Distribution</h3>
            </div>
            <div style={{ padding: '1rem 1.25rem' }}>
              {statusItems.map((item) => {
                const pct = totalBk > 0 ? Math.round((item.value / totalBk) * 100) : 0;
                return (
                  <div key={item.label} style={{ marginBottom: '0.85rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.3rem' }}>
                      <span style={{ fontWeight: 600, fontSize: '0.85rem', color: item.color }}>{item.label}</span>
                      <span style={{ fontSize: '0.82rem', color: '#64748b' }}>{item.value} ({pct}%)</span>
                    </div>
                    <div style={{ background: '#e2e8f0', borderRadius: 9999, height: 10, overflow: 'hidden' }}>
                      <div style={{
                        width: `${pct}%`,
                        height: '100%',
                        background: item.color,
                        borderRadius: 9999,
                        transition: 'width 0.6s ease',
                      }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Daily trend table */}
          {daily.length > 0 && (
            <div className="card" style={{ marginBottom: '1.25rem' }}>
              <div className="card-header">
                <h3 className="card-title">📅 Daily Booking Trend (Last {days} days)</h3>
              </div>
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Bookings</th>
                      <th>Revenue</th>
                      <th style={{ minWidth: 100 }}>Trend</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(() => {
                      const maxC = Math.max(...daily.map((d) => d.count || 0), 1);
                      return daily.slice(-20).reverse().map((d, i) => (
                        <tr key={i}>
                          <td><strong>{d.date}</strong></td>
                          <td>{d.count}</td>
                          <td><strong style={{ color: '#16a34a' }}>{fmtINR(d.revenue)}</strong></td>
                          <td>
                            <div style={{ background: '#e2e8f0', borderRadius: 9999, height: 7, overflow: 'hidden' }}>
                              <div style={{
                                width: `${Math.round((d.count / maxC) * 100)}%`,
                                height: '100%',
                                background: '#3b82f6',
                                borderRadius: 9999,
                              }} />
                            </div>
                          </td>
                        </tr>
                      ));
                    })()}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Monthly revenue */}
          {monthly.length > 0 && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">📆 Monthly Revenue Trend</h3>
              </div>
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Month</th>
                      <th>Revenue</th>
                      <th>Transactions</th>
                      <th style={{ minWidth: 120 }}>Bar</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(() => {
                      const maxR = Math.max(...monthly.map((m) => m.total || 0), 1);
                      return monthly.slice().reverse().map((m, i) => (
                        <tr key={i}>
                          <td><strong>{m.month}</strong></td>
                          <td><strong style={{ color: '#16a34a' }}>{fmtINR(m.total)}</strong></td>
                          <td>{m.count}</td>
                          <td>
                            <div style={{ background: '#e2e8f0', borderRadius: 9999, height: 8, overflow: 'hidden' }}>
                              <div style={{
                                width: `${Math.round((m.total / maxR) * 100)}%`,
                                height: '100%',
                                background: '#7c3aed',
                                borderRadius: 9999,
                              }} />
                            </div>
                          </td>
                        </tr>
                      ));
                    })()}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      ) : null}
    </div>
  );
};

// ── Tab definitions ────────────────────────────────────────────────────────────
const TABS = [
  { id: 'daily',   label: '📊 Daily Bookings',     desc: 'Booking counts by period with KPIs' },
  { id: 'revenue', label: '💰 Revenue Summary',    desc: 'Revenue breakdown by payment method' },
  { id: 'routes',  label: '🗺️ Route Performance',  desc: 'Top routes and payment methods' },
  { id: 'status',  label: '📈 Business Overview',  desc: 'Overall booking status & trends' },
];

// ── Main AdminReports ─────────────────────────────────────────────────────────
const AdminReports = () => {
  const [tab, setTab] = useState('daily');
  const [routes, setRoutes] = useState([]);
  const [routesLoading, setRoutesLoading] = useState(true);

  useEffect(() => {
    api.get('/routes/', { params: { page_size: 1000 } })
      .then((res) => {
        const list = res?.data?.results;
        setRoutes(Array.isArray(list) ? list : []);
      })
      .catch((err) => {
        console.error('[AdminReports] failed to load routes', err?.response?.data || err.message);
        setRoutes([]);
      })
      .finally(() => setRoutesLoading(false));
  }, []);

  const activeTab = TABS.find((t) => t.id === tab) || TABS[0];

  return (
    <div className="admin-layout">
      <AdminSidebar />
      <div className="admin-content">
        {/* Page header */}
        <div style={{ marginBottom: '1.25rem' }}>
          <h1 className="page-title" style={{ margin: 0 }}>Reports</h1>
          <p style={{ color: '#64748b', fontSize: '0.85rem', marginTop: '0.25rem' }}>
            {activeTab.desc}
          </p>
        </div>

        {/* Tab Bar */}
        <div style={{ borderBottom: '2px solid #e2e8f0', marginBottom: '1.5rem', display: 'flex', gap: '0.15rem', overflowX: 'auto' }}>
          {TABS.map((t) => (
            <button key={t.id} style={tabStyle(tab === t.id)} onClick={() => setTab(t.id)}>
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        {tab === 'daily'   && <DailyBookingsReport routes={routesLoading ? [] : routes} />}
        {tab === 'revenue' && <RevenueReport        routes={routesLoading ? [] : routes} />}
        {tab === 'routes'  && <RoutePerformanceReport />}
        {tab === 'status'  && <BookingStatusReport />}
      </div>
    </div>
  );
};

export default AdminReports;
