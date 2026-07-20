import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getProfile, updateProfile } from '../api/auth';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const Profile = () => {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ first_name: '', last_name: '', username: '', phone: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profileData, setProfileData] = useState(null);

  useEffect(() => {
    getProfile()
      .then(data => {
        setProfileData(data);
        setForm({ first_name: data.first_name || '', last_name: data.last_name || '', username: data.username || '', phone: data.phone || '' });
      })
      .catch(() => { toast.error('Failed to load profile'); navigate('/'); })
      .finally(() => setLoading(false));
  }, [navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await updateProfile(form);
      setProfileData(updated);
      const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
      const newUser = { ...storedUser, first_name: updated.first_name, last_name: updated.last_name };
      localStorage.setItem('user', JSON.stringify(newUser));
      if (setUser) setUser(newUser);
      toast.success('Profile updated!');
    } catch (err) {
      const errors = err.response?.data;
      const msg = errors
        ? Object.entries(errors).map(([k, v]) => `${k}: ${Array.isArray(v) ? v[0] : v}`).join(' | ')
        : 'Failed to update profile';
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return (
    <div className="page"><div className="loading-spinner"><div className="spinner" /><span>Loading profile...</span></div></div>
  );

  const initials = (profileData?.first_name?.[0] || profileData?.email?.[0] || '?').toUpperCase();
  const memberSince = profileData?.created_at
    ? new Date(profileData.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
    : '—';

  return (
    <div>
      {/* Profile Header Banner */}
      <div className="profile-header">
        <div className="profile-avatar-lg">{initials}</div>
        <div className="profile-name">{profileData?.first_name} {profileData?.last_name}</div>
        <div className="profile-email">{profileData?.email}</div>
        <div style={{ marginTop: '0.75rem', display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <span className={`badge ${profileData?.role === 'admin' ? 'badge-warning' : 'badge-info'}`}>
            {profileData?.role?.toUpperCase()}
          </span>
          <span className="badge badge-secondary" style={{ background: 'rgba(255,255,255,0.15)', color: 'rgba(255,255,255,0.85)', border: 'none' }}>
            Member since {memberSince}
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="page">
        <div className="container" style={{ maxWidth: 640 }}>

          {/* Edit Form */}
          <div className="card mb-4">
            <div className="card-header">
              <h2 className="card-title">Edit Personal Details</h2>
              <p className="card-subtitle">Update your profile information</p>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">First Name</label>
                  <input className="form-control" placeholder="First name"
                    value={form.first_name} onChange={e => setForm(p => ({ ...p, first_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name</label>
                  <input className="form-control" placeholder="Last name"
                    value={form.last_name} onChange={e => setForm(p => ({ ...p, last_name: e.target.value }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Username</label>
                <input className="form-control" placeholder="Username"
                  value={form.username} onChange={e => setForm(p => ({ ...p, username: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input className="form-control" value={profileData?.email || ''} disabled />
                <p className="form-hint">Email address cannot be changed</p>
              </div>
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input className="form-control" placeholder="+91 XXXXX XXXXX"
                  value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} />
              </div>
              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={saving}>
                  {saving ? '⏳ Saving...' : 'Save Changes'}
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => navigate(-1)}>Cancel</button>
              </div>
            </form>
          </div>

          {/* Quick Links */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Quick Links</h3>
            </div>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <Link to="/my-bookings" className="btn btn-outline">🎟️ My Bookings</Link>
              <Link to="/" className="btn btn-outline">🏠 Home</Link>
              {user?.role === 'admin' && <Link to="/admin" className="btn btn-outline">⚙️ Admin Panel</Link>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;