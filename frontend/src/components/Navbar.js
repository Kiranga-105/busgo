import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const Navbar = () => {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out successfully');
    navigate('/login');
  };

  const initials = user
    ? (user.first_name ? user.first_name[0] : (user.email ? user.email[0] : 'U')).toUpperCase()
    : '';

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="navbar">
      <Link to="/" className="navbar-brand">
        <div className="navbar-brand-icon">🚌</div>
        BusGo
      </Link>

      <div className="navbar-links">
        <Link
          to="/"
          className="navbar-link"
          style={isActive('/') ? { color: 'white', background: 'rgba(255,255,255,0.15)' } : {}}
        >
          Home
        </Link>
        <Link
          to="/search"
          className="navbar-link"
          style={isActive('/search') ? { color: 'white', background: 'rgba(255,255,255,0.15)' } : {}}
        >
          Search Buses
        </Link>

        {user ? (
          <>
            {isAdmin() && (
              <Link
                to="/admin"
                className="navbar-link"
                style={location.pathname.startsWith('/admin') ? { color: 'white', background: 'rgba(255,255,255,0.15)' } : {}}
              >
                ⚙ Admin
              </Link>
            )}
            <Link
              to="/my-bookings"
              className="navbar-link"
              style={isActive('/my-bookings') ? { color: 'white', background: 'rgba(255,255,255,0.15)' } : {}}
            >
              My Bookings
            </Link>
            <div className="navbar-divider" />
            <Link to="/profile" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', textDecoration: 'none' }}>
              <div className="navbar-avatar" title={user.first_name || user.email}>
                {initials}
              </div>
            </Link>
            <button className="navbar-btn" onClick={handleLogout}>
              Sign Out
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="navbar-btn">
              Login
            </Link>
            <Link to="/register" className="navbar-btn navbar-btn-primary">
              Register
            </Link>
          </>
        )}
      </div>
    </nav>
  );
};

export default Navbar;