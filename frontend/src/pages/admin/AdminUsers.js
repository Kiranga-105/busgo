import React, { useState, useEffect, useCallback } from 'react';
import { AdminSidebar } from './AdminDashboard';
import {
  getAdminUsers, blockUser, assignUserRole,
  resetUserPassword, deleteAdminUser,
} from '../../api/auth';
import toast from 'react-hot-toast';

const formatDate = (dt) => dt ? new Date(dt).toLocaleDateString('en-IN', {
  day: 'numeric', month: 'short', year: 'numeric'
}) : '-';

const AdminUsers = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [showResetModal, setShowResetModal] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const loadUsers = useCallback(() => {
    setLoading(true);
    getAdminUsers()
      .then(d => setUsers(d.results || d))
      .catch(() => toast.error('Failed to load users'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { loadUsers(); }, [loadUsers]);

  const filtered = users.filter(u => {
    const matchSearch = !search || (
      u.email?.toLowerCase().includes(search.toLowerCase()) ||
      u.first_name?.toLowerCase().includes(search.toLowerCase()) ||
      u.last_name?.toLowerCase().includes(search.toLowerCase())
    );
    const matchRole = !roleFilter || u.role === roleFilter;
    return matchSearch && matchRole;
  });

  const handleBlock = async (user) => {
    const action = user.is_active ? 'block' : 'unblock';
    const confirm = window.confirm(`${action === 'block' ? 'Block' : 'Unblock'} ${user.email}?`);
    if (!confirm) return;
    try {
      await blockUser(user.id, action);
      setUsers(prev => prev.map(u => u.id === user.id ? { ...u, is_active: !u.is_active } : u));
      toast.success(`User ${action}ed successfully`);
    } catch {
      toast.error(`Failed to ${action} user`);
    }
  };

  const handleRoleChange = async (user, newRole) => {
    if (user.role === newRole) return;
    if (!window.confirm(`Change ${user.email}'s role to ${newRole}?`)) return;
    try {
      await assignUserRole(user.id, newRole);
      setUsers(prev => prev.map(u => u.id === user.id ? { ...u, role: newRole } : u));
      toast.success('Role updated successfully');
    } catch {
      toast.error('Failed to update role');
    }
  };

  const handleDelete = async (user) => {
    if (!window.confirm(`Permanently delete ${user.email}? This cannot be undone.`)) return;
    try {
      await deleteAdminUser(user.id);
      setUsers(prev => prev.filter(u => u.id !== user.id));
      toast.success('User deleted');
    } catch {
      toast.error('Failed to delete user');
    }
  };

  const openResetPassword = (user) => {
    setSelectedUser(user);
    setNewPassword('');
    setShowResetModal(true);
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }
    setSaving(true);
    try {
      await resetUserPassword(selectedUser.id, newPassword);
      toast.success('Password reset successfully');
      setShowResetModal(false);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to reset password');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="admin-layout">
      <AdminSidebar />
      <div className="admin-content">
        <div className="flex-between mb-3">
          <h1 className="page-title" style={{ margin: 0 }}>User Management</h1>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <input
              className="form-control"
              style={{ width: 220 }}
              placeholder="Search by name or email..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            <select
              className="form-control"
              style={{ width: 130 }}
              value={roleFilter}
              onChange={e => setRoleFilter(e.target.value)}
            >
              <option value="">All Roles</option>
              <option value="user">User</option>
              <option value="admin">Admin</option>
            </select>
          </div>
        </div>

        <div className="card mb-2" style={{ padding: '0.75rem 1.5rem', display: 'flex', gap: '2rem' }}>
          <span>Total: <strong>{users.length}</strong></span>
          <span>Admins: <strong>{users.filter(u => u.role === 'admin').length}</strong></span>
          <span>Active: <strong>{users.filter(u => u.is_active).length}</strong></span>
          <span>Blocked: <strong>{users.filter(u => !u.is_active).length}</strong></span>
        </div>

        {loading ? (
          <div className="loading">Loading users...</div>
        ) : (
          <div className="card">
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Joined</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(u => (
                    <tr key={u.id}>
                      <td style={{ fontWeight: 600 }}>{u.first_name} {u.last_name}</td>
                      <td style={{ fontSize: '0.85rem' }}>{u.email}</td>
                      <td>{u.phone || '-'}</td>
                      <td>
                        <select
                          className="form-control"
                          style={{ padding: '0.2rem 0.5rem', fontSize: '0.8rem', width: 90 }}
                          value={u.role}
                          onChange={e => handleRoleChange(u, e.target.value)}
                        >
                          <option value="user">User</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                      <td>
                        <span className={`badge ${u.is_active ? 'badge-success' : 'badge-danger'}`}>
                          {u.is_active ? 'Active' : 'Blocked'}
                        </span>
                      </td>
                      <td style={{ fontSize: '0.8rem', color: '#64748b' }}>{formatDate(u.created_at)}</td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                          <button
                            className={`btn btn-sm ${u.is_active ? 'btn-warning' : 'btn-success'}`}
                            onClick={() => handleBlock(u)}
                            style={{ fontSize: '0.75rem' }}
                          >
                            {u.is_active ? 'Block' : 'Unblock'}
                          </button>
                          <button
                            className="btn btn-outline btn-sm"
                            onClick={() => openResetPassword(u)}
                            style={{ fontSize: '0.75rem' }}
                          >
                            Reset Pwd
                          </button>
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDelete(u)}
                            style={{ fontSize: '0.75rem' }}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan="7" style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
                        No users found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Reset Password Modal */}
        {showResetModal && (
          <div className="modal-overlay" onClick={() => setShowResetModal(false)}>
            <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 400 }}>
              <div className="modal-header">
                <h3>Reset Password</h3>
                <button className="modal-close" onClick={() => setShowResetModal(false)}>×</button>
              </div>
              <p style={{ color: '#64748b', marginBottom: '1rem', fontSize: '0.9rem' }}>
                Resetting password for: <strong>{selectedUser?.email}</strong>
              </p>
              <form onSubmit={handleResetPassword}>
                <div className="form-group">
                  <label className="form-label">New Password</label>
                  <input
                    type="password"
                    className="form-control"
                    placeholder="Min. 8 characters"
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    required
                    minLength={8}
                  />
                </div>
                <div style={{ display: 'flex', gap: '1rem' }}>
                  <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={saving}>
                    {saving ? 'Resetting...' : 'Reset Password'}
                  </button>
                  <button type="button" className="btn btn-secondary" onClick={() => setShowResetModal(false)}>
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminUsers;