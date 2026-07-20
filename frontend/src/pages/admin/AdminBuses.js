import React, { useState, useEffect } from 'react';
import { AdminSidebar } from './AdminDashboard';
import api from '../../api/axios';
import toast from 'react-hot-toast';

const BUS_TYPES = [
  { value: 'sleeper', label: 'Sleeper' },
  { value: 'semi_sleeper', label: 'Semi Sleeper' },
  { value: 'ac_seater', label: 'AC Seater' },
  { value: 'non_ac_seater', label: 'Non AC Seater' },
  { value: 'volvo', label: 'Volvo AC' },
  { value: 'luxury', label: 'Luxury' },
];

const emptyForm = {
  bus_number: '', bus_name: '', bus_type: 'ac_seater',
  total_seats: 40, amenities: '', is_active: true
};

const AdminBuses = () => {
  const [buses, setBuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  const loadBuses = () => {
    setLoading(true);
    api.get('/buses/').then(r => setBuses(r.data.results || r.data))
      .catch(() => toast.error('Failed to load buses'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadBuses(); }, []);

  const openCreate = () => {
    setForm(emptyForm);
    setEditId(null);
    setShowModal(true);
  };

  const openEdit = (bus) => {
    setForm({
      bus_number: bus.bus_number, bus_name: bus.bus_name, bus_type: bus.bus_type,
      total_seats: bus.total_seats, amenities: (bus.amenities || []).join(', '),
      is_active: bus.is_active
    });
    setEditId(bus.id);
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      ...form,
      amenities: form.amenities ? form.amenities.split(',').map(s => s.trim()).filter(Boolean) : [],
      total_seats: parseInt(form.total_seats),
    };
    try {
      if (editId) {
        await api.patch(`/buses/${editId}/`, payload);
        toast.success('Bus updated');
      } else {
        await api.post('/buses/', payload);
        toast.success('Bus created');
      }
      setShowModal(false);
      loadBuses();
    } catch (err) {
      toast.error(Object.values(err.response?.data || {}).flat().join(', ') || 'Failed to save');
    } finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this bus?')) return;
    try {
      await api.delete(`/buses/${id}/`);
      setBuses(prev => prev.filter(b => b.id !== id));
      toast.success('Bus deleted');
    } catch { toast.error('Failed to delete bus'); }
  };

  const filteredBuses = buses.filter(b => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      b.bus_number?.toLowerCase().includes(q) ||
      b.bus_name?.toLowerCase().includes(q) ||
      b.bus_type?.toLowerCase().includes(q) ||
      (b.bus_type_display || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="admin-layout">
      <AdminSidebar />
      <div className="admin-content">
        <div className="flex-between mb-3">
          <h1 className="page-title" style={{ margin: 0 }}>Buses ({filteredBuses.length}{search ? ` of ${buses.length}` : ''})</h1>
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <input
              className="form-control"
              style={{ fontSize: '0.85rem', padding: '0.45rem 0.75rem', width: 200 }}
              placeholder="Search bus number, name..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            <button className="btn btn-primary btn-sm" onClick={openCreate}>+ Add Bus</button>
          </div>
        </div>

        {loading ? <div className="loading">Loading buses...</div> : (
          <div className="card">
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Bus Number</th><th>Name</th><th>Type</th><th>Seats</th>
                    <th>Amenities</th><th>Status</th><th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBuses.map(b => (
                    <tr key={b.id}>
                      <td style={{ fontWeight: 700, fontFamily: 'monospace' }}>{b.bus_number}</td>
                      <td>{b.bus_name}</td>
                      <td><span className="badge badge-info">{b.bus_type_display || b.bus_type}</span></td>
                      <td>{b.total_seats}</td>
                      <td>
                        {(b.amenities || []).map(a => (
                          <span key={a} className="badge badge-secondary" style={{ marginRight: '0.25rem' }}>{a}</span>
                        ))}
                      </td>
                      <td><span className={`badge ${b.is_active ? 'badge-success' : 'badge-secondary'}`}>{b.is_active ? 'Active' : 'Inactive'}</span></td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <button className="btn btn-outline btn-sm" onClick={() => openEdit(b)}>Edit</button>
                          <button className="btn btn-danger btn-sm" onClick={() => handleDelete(b.id)}>Delete</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredBuses.length === 0 && (
                    <tr><td colSpan="7" style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>{search ? 'No buses match your search' : 'No buses yet'}</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {showModal && (
          <div className="modal-overlay" onClick={() => setShowModal(false)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h3>{editId ? 'Edit Bus' : 'Add Bus'}</h3>
                <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
              </div>
              <form onSubmit={handleSave}>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Bus Number</label>
                    <input className="form-control" placeholder="MH12AB1234" value={form.bus_number}
                      onChange={e => setForm({...form, bus_number: e.target.value})} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Bus Name</label>
                    <input className="form-control" placeholder="Express Travels" value={form.bus_name}
                      onChange={e => setForm({...form, bus_name: e.target.value})} required />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Bus Type</label>
                    <select className="form-control" value={form.bus_type}
                      onChange={e => setForm({...form, bus_type: e.target.value})}>
                      {BUS_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Total Seats</label>
                    <input type="number" className="form-control" value={form.total_seats}
                      onChange={e => setForm({...form, total_seats: e.target.value})} required />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Amenities (comma separated)</label>
                  <input className="form-control" placeholder="WiFi, USB Charging, Blanket"
                    value={form.amenities} onChange={e => setForm({...form, amenities: e.target.value})} />
                </div>
                <div className="form-group">
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                    <input type="checkbox" checked={form.is_active}
                      onChange={e => setForm({...form, is_active: e.target.checked})} />
                    Active (visible to users)
                  </label>
                </div>
                <div style={{ display: 'flex', gap: '1rem' }}>
                  <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={saving}>
                    {saving ? 'Saving...' : (editId ? 'Update Bus' : 'Add Bus')}
                  </button>
                  <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminBuses;