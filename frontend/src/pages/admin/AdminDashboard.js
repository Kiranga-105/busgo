import React, { useState, useEffect } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { getAllBookings } from '../../api/bookings';
import { getAllSchedules } from '../../api/schedules';

const NAV_ITEMS = [
  { section: 'Overview', items: [
    { to: '/admin', label: 'Dashboard', icon: '📊', end: true },
  ]},
  { section: 'Operations', items: [
    { to: '/admin/schedules', label: 'Schedules', icon: '📅' },
    { to: '/admin/seats', label: 'Seat Inventory', icon: '💺' },
    { to: '/admin/routes', label: 'Routes & Cities', icon: '🗺️' },
    { to: '/admin/buses', label: 'Buses', icon: '🚌' },
  ]},
  { section: 'Finance', items: [
    { to: '/admin/bookings', label: 'Bookings', icon: '🎟️' },
    { to: '/admin/payments', label: 'Payments', icon: '💳' },
  ]},
  { section: 'Insights', items: [
    { to: '/admin/analytics', label: 'Analytics', icon: '📈' },
    { to: '/admin/reports', label: 'Reports', icon: '📋' },
  ]},
  { section: 'Users', items: [
    { to: '/admin/users', label: 'User Management', icon: '👥' },
  ]},
];

const AdminSidebar = () => (
  <aside className="admin-sidebar">
    <div className="admin-sidebar-header">
      <div className="admin-sidebar-logo">⚙️ BusGo Admin</div>
      <div className="admin-sidebar-sub">Control Panel</div>
    </div>

    {NAV_ITEMS.map(group => (
      <div key={group.section} className="admin-sidebar-section">
        <div className="admin-sidebar-section-label">{group.section}</div>
        {group.items.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => `admin-nav-link${isActive ? ' active' : ''}`}
          >
            <span className="nav-icon">{item.icon}</span>
            {item.label}
          </NavLink>
        ))}
      </div>
    ))}

    <div className="admin-sidebar-footer">
      <Link to="/" className="admin-nav-link">
        <span className="nav-icon">🏠</span>
        Back to Site
      </Link>
    </div>
  </aside>
);

const AdminDashboard = () => {
  const [stats, setStats] = useState({
    totalBookings: 0, confirmedBookings: 0, pendingBookings: 0, cancelledBookings: 0,
    totalRevenue: 0, totalSchedules: 0,
  });
  const [recentBookings, setRecentBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      getAllBookings({ page_size: 1000 }).catch(() => ({ results: [], count: 0 })),
      getAllSchedules({ page_size: 1000 }).catch(() => ({ results: [], count: 0 })),
    ]).then(([bookingsRes, schedulesRes]) => {
      const bookings = bookingsRes.results || bookingsRes;
      const schedules = schedulesRes.results || schedulesRes;
      const confirmed = bookings.filter(b => b.status === 'confirmed');
      const revenue = confirmed.reduce((sum, b) => sum + parseFloat(b.total_fare || 0), 0);
      setStats({
        totalBookings: bookings.length,
        confirmedBookings: confirmed.length,
        pendingBookings: bookings.filter(b => b.status === 'pending').length,
        cancelledBookings: bookings.filter(b => b.status === 'cancelled').length,
        totalRevenue: revenue,
        totalSchedules: schedules.length,
      });
      setRecentBookings(bookings.slice(0, 5));
    }).finally(() => setLoading(false));
  }, []);

  const statCards = [
    { label: 'Total Bookings', value: stats.totalBookings, color: '#1e40af', icon: '🎟️', bg: '#eff6ff' },
    { label: 'Confirmed', value: stats.confirmedBookings, color: '#16a34a', icon: '✅', bg: '#f0fdf4' },
    { label: 'Pending', value: stats.pendingBookings, color: '#d97706', icon: '⏳', bg: '#fffbeb' },
    { label: 'Cancelled', value: stats.cancelledBookings, color: '#dc2626', icon: '❌', bg: '#fef2f2' },
    { label: 'Total Revenue', value: `₹${stats.totalRevenue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`, color: '#7c3aed', icon: '💰', bg: '#f5f3ff' },
    { label: 'Active Schedules', value: stats.totalSchedules, color: '#0891b2', icon: '📅', bg: '#f0f9ff' },
  ];

  return (
    <div className="admin-layout">
      <AdminSidebar />
      <div className="admin-content">
        <div className="admin-page-header">
          <div>
            <h1 className="admin-page-title">Dashboard</h1>
            <p className="page-subtitle">Welcome back — here's what's happening</p>
          </div>
        </div>

        {loading ? (
          <div className="loading-spinner"><div className="spinner" /><span>Loading stats...</span></div>
        ) : (
          <>
            <div className="stats-grid">
              {statCards.map(s => (
                <div key={s.label} className="stat-card" style={{ '--stat-color': s.color }}>
                  <div className="stat-icon" style={{ background: s.bg }}>
                    {s.icon}
                  </div>
                  <div className="stat-value" style={{ color: s.color }}>{s.value}</div>
                  <div className="stat-label">{s.label}</div>
                </div>
              ))}
            </div>

            <div className="card">
              <div className="card-header flex-between">
                <div>
                  <h3 className="card-title">Recent Bookings</h3>
                  <p className="card-subtitle">Latest 5 bookings across all routes</p>
                </div>
                <Link to="/admin/bookings" className="btn btn-outline btn-sm">View All →</Link>
              </div>
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Booking ID</th>
                      <th>Passenger</th>
                      <th>Route</th>
                      <th>Seats</th>
                      <th>Fare</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentBookings.map(b => (
                      <tr key={b.id}>
                        <td className="td-mono">{b.booking_id?.slice(0, 8)}…</td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{b.passenger_name}</div>
                          <div style={{ fontSize: '0.78rem', color: '#64748b' }}>{b.passenger_email}</div>
                        </td>
                        <td>{b.schedule_info?.source} → {b.schedule_info?.destination}</td>
                        <td>{b.seats?.map(s => s.seat_number).join(', ')}</td>
                        <td style={{ fontWeight: 700 }}>₹{b.total_fare}</td>
                        <td>
                          <span className={`badge badge-${
                            b.status === 'confirmed' ? 'success' :
                            b.status === 'pending' ? 'warning' :
                            b.status === 'cancelled' ? 'danger' : 'secondary'
                          }`}>{b.status}</span>
                        </td>
                      </tr>
                    ))}
                    {recentBookings.length === 0 && (
                      <tr><td colSpan="6" style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>No bookings yet</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export { AdminSidebar };
export default AdminDashboard;