import React, { useState, useEffect } from 'react';
import { getAllSchedules, createSchedule, updateSchedule, deleteSchedule } from '../../api/schedules';
import { AdminSidebar } from './AdminDashboard';
import api from '../../api/axios';
import toast from 'react-hot-toast';

const formatDateTime = (dt) => dt ? new Date(dt).toLocaleString('en-IN', {
  day: 'numeric', month: 'short', year: 'numeric',
  hour: '2-digit', minute: '2-digit', hour12: true
}) : '-';

/**
 * Convert a UTC ISO string to a local datetime-local input value (YYYY-MM-DDTHH:mm).
 * datetime-local inputs work in local time, but the API returns UTC strings.
 * We subtract the timezone offset to get the equivalent local time string.
 */
const toLocalDatetimeInput = (utcStr) => {
  if (!utcStr) return '';
  const d = new Date(utcStr);
  if (isNaN(d.getTime())) return '';
  const offsetMs = d.getTimezoneOffset() * 60000;
  const localDate = new Date(d.getTime() - offsetMs);
  return localDate.toISOString().slice(0, 16);
};

/**
 * Convert a datetime-local string (local time, no TZ) back to UTC ISO string for the API.
 */
const localInputToUTC = (localStr) => {
  if (!localStr) return '';
  // datetime-local gives us "YYYY-MM-DDTHH:mm" in local time
  // new Date() with no TZ suffix interprets as local time
  const d = new Date(localStr);
  if (isNaN(d.getTime())) return '';
  return d.toISOString();
};

const emptyForm = {
  route: '', bus: '', departure_time: '', arrival_time: '',
  fare: '', available_seats: '', status: 'scheduled', is_active: true
};

const today = () => new Date().toISOString().slice(0, 10);

const AdminSchedules = () => {
  const [schedules, setSchedules] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [buses, setBuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [repeatDays, setRepeatDays] = useState(1);
  const [savingProgress, setSavingProgress] = useState({ done: 0, total: 0 });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  useEffect(() => {
    Promise.all([
      getAllSchedules(),
      api.get('/routes/?page_size=200').then(r => r.data),
      api.get('/buses/?page_size=200').then(r => r.data),
    ]).then(([schedRes, routeRes, busRes]) => {
      setSchedules(schedRes.results || schedRes);
      setRoutes(routeRes.results || routeRes);
      setBuses(busRes.results || busRes);
    }).catch(() => toast.error('Failed to load data'))
      .finally(() => setLoading(false));
  }, []);

  const openCreate = () => { setForm(emptyForm); setEditId(null); setRepeatDays(1); setSavingProgress({ done: 0, total: 0 }); setShowModal(true); };
  const openEdit = (s) => {
    setForm({
      // Use route_id / bus_id (FK IDs) returned by ScheduleListSerializer
      route: s.route_id || s.route || '',
      bus: s.bus_id || s.bus || '',
      // Convert UTC ISO times to local datetime-local format
      departure_time: toLocalDatetimeInput(s.departure_time),
      arrival_time: toLocalDatetimeInput(s.arrival_time),
      fare: s.fare || '',
      available_seats: s.available_seats || '',
      status: s.status || 'scheduled',
      is_active: s.is_active !== undefined ? s.is_active : true,
    });
    setEditId(s.id);
    setShowModal(true);
  };

  /** Add N days (as ms) to a local datetime-local string, return new datetime-local string */
  const shiftDays = (localStr, days) => {
    if (!localStr) return localStr;
    const d = new Date(localStr); // interpreted as local
    d.setDate(d.getDate() + days);
    // Format back to YYYY-MM-DDTHH:mm (local)
    const pad = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);

    if (editId) {
      // Edit mode: single update, no repeat
      const payload = {
        ...form,
        departure_time: localInputToUTC(form.departure_time),
        arrival_time: localInputToUTC(form.arrival_time),
      };
      try {
        await updateSchedule(editId, payload);
        const refreshed = await getAllSchedules();
        setSchedules(refreshed.results || refreshed);
        toast.success('Schedule updated');
        setShowModal(false);
      } catch (err) {
        const msg = Object.values(err.response?.data || {}).flat().join(', ') || 'Failed to save';
        toast.error(msg);
      } finally {
        setSaving(false);
      }
      return;
    }

    // Create mode: repeat for N days
    const days = Math.max(1, Math.min(parseInt(repeatDays) || 1, 90));
    setSavingProgress({ done: 0, total: days });
    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < days; i++) {
      const depLocal = shiftDays(form.departure_time, i);
      const arrLocal = shiftDays(form.arrival_time, i);
      const payload = {
        ...form,
        departure_time: localInputToUTC(depLocal),
        arrival_time: localInputToUTC(arrLocal),
      };
      try {
        await createSchedule(payload);
        successCount++;
      } catch {
        failCount++;
      }
      setSavingProgress({ done: i + 1, total: days });
    }

    // Reload list after all creations
    try {
      const refreshed = await getAllSchedules();
      setSchedules(refreshed.results || refreshed);
    } catch { /* ignore reload error */ }

    if (failCount === 0) {
      toast.success(`${successCount} schedule${successCount !== 1 ? 's' : ''} created successfully!`);
    } else {
      toast.error(`Created ${successCount}, failed ${failCount}`);
    }

    setSaving(false);
    setSavingProgress({ done: 0, total: 0 });
    if (successCount > 0) setShowModal(false);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this schedule?')) return;
    try {
      await deleteSchedule(id);
      setSchedules(prev => prev.filter(s => s.id !== id));
      toast.success('Schedule deleted');
    } catch {
      toast.error('Failed to delete schedule');
    }
  };

  const filteredSchedules = schedules.filter(s => {
    const matchSearch = !search || (
      s.source_city?.toLowerCase().includes(search.toLowerCase()) ||
      s.destination_city?.toLowerCase().includes(search.toLowerCase()) ||
      s.bus_name?.toLowerCase().includes(search.toLowerCase()) ||
      s.bus_number?.toLowerCase().includes(search.toLowerCase())
    );
    const matchStatus = !statusFilter || s.status === statusFilter;
    const depDate = s.departure_time ? s.departure_time.slice(0, 10) : '';
    const matchFrom = !dateFrom || depDate >= dateFrom;
    const matchTo = !dateTo || depDate <= dateTo;
    return matchSearch && matchStatus && matchFrom && matchTo;
  });

  return (
    <div className="admin-layout">
      <AdminSidebar />
      <div className="admin-content">
        <div className="flex-between mb-3">
          <h1 className="page-title" style={{ margin: 0 }}>Schedules</h1>
          <button className="btn btn-primary" onClick={openCreate}>+ Add Schedule</button>
        </div>

        {/* Filters */}
        <div className="card mb-3" style={{ padding: '1rem 1.5rem' }}>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <div className="form-group" style={{ marginBottom: 0, maxWidth: 200 }}>
              <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Search</label>
              <input
                className="form-control"
                style={{ fontSize: '0.85rem', padding: '0.45rem 0.75rem' }}
                placeholder="City, bus, number..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Status</label>
              <select className="form-control" style={{ fontSize: '0.85rem', padding: '0.45rem 0.75rem', minWidth: 130 }} value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                <option value="">All Status</option>
                <option value="scheduled">Scheduled</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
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
              <button className="btn btn-outline btn-sm" onClick={() => {
                setSearch(''); setStatusFilter(''); setDateFrom(''); setDateTo('');
              }}>✕ Clear</button>
            </div>
          </div>
          <div style={{ marginTop: '0.5rem', fontSize: '0.82rem', color: '#64748b' }}>
            Showing {filteredSchedules.length} of {schedules.length} schedules
          </div>
        </div>

        {loading ? <div className="loading">Loading...</div> : (
          <div className="card">
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Route</th><th>Bus</th><th>Departure</th><th>Arrival</th>
                    <th>Fare</th><th>Seats</th><th>Status</th><th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSchedules.map(s => (
                    <tr key={s.id}>
                      <td>{s.source_city} → {s.destination_city}</td>
                      <td>{s.bus_name} ({s.bus_number})</td>
                      <td style={{ fontSize: '0.85rem' }}>{formatDateTime(s.departure_time)}</td>
                      <td style={{ fontSize: '0.85rem' }}>{formatDateTime(s.arrival_time)}</td>
                      <td>₹{s.fare}</td>
                      <td>{s.available_seats}</td>
                      <td><span className={`badge badge-${s.status === 'scheduled' ? 'info' : s.status === 'completed' ? 'success' : 'secondary'}`}>{s.status}</span></td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <button className="btn btn-outline btn-sm" onClick={() => openEdit(s)}>Edit</button>
                          <button className="btn btn-danger btn-sm" onClick={() => handleDelete(s.id)}>Delete</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredSchedules.length === 0 && (
                    <tr><td colSpan="8" style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>No schedules found</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {showModal && (
          <div className="modal-overlay" onClick={() => setShowModal(false)}>
            <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 640 }}>
              <div className="modal-header">
                <h3>{editId ? 'Edit Schedule' : 'Create Schedule'}</h3>
                <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
              </div>
              <form onSubmit={handleSave}>
                <div className="form-group">
                  <label className="form-label">Route</label>
                  <select className="form-control" value={form.route} onChange={e => setForm({...form, route: e.target.value})} required>
                    <option value="">Select Route</option>
                    {routes.map(r => <option key={r.id} value={r.id}>{r.source_city_name} → {r.destination_city_name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Bus</label>
                  <select className="form-control" value={form.bus} onChange={e => setForm({...form, bus: e.target.value})} required>
                    <option value="">Select Bus</option>
                    {buses.map(b => <option key={b.id} value={b.id}>{b.bus_number} - {b.bus_name}</option>)}
                  </select>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Departure</label>
                    <input
                      type="datetime-local"
                      className="form-control"
                      value={form.departure_time}
                      onChange={e => setForm({...form, departure_time: e.target.value})}
                      style={{ minWidth: 0, width: '100%' }}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Arrival</label>
                    <input
                      type="datetime-local"
                      className="form-control"
                      value={form.arrival_time}
                      onChange={e => setForm({...form, arrival_time: e.target.value})}
                      style={{ minWidth: 0, width: '100%' }}
                      required
                    />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Fare (₹)</label>
                    <input type="number" className="form-control" value={form.fare}
                      onChange={e => setForm({...form, fare: e.target.value})} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Available Seats</label>
                    <input type="number" className="form-control" value={form.available_seats}
                      onChange={e => setForm({...form, available_seats: e.target.value})} required />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-control" value={form.status} onChange={e => setForm({...form, status: e.target.value})}>
                    <option value="scheduled">Scheduled</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
                <div className="form-group">
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                    <input type="checkbox" checked={form.is_active}
                      onChange={e => setForm({...form, is_active: e.target.checked})} />
                    Active (visible to users)
                  </label>
                </div>
                {/* Repeat for N days – only shown when creating */}
                {!editId && (
                  <div style={{ background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: 8, padding: '0.85rem 1rem', marginBottom: '1rem' }}>
                    <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#0369a1', marginBottom: '0.5rem' }}>
                      🔁 Repeat Schedule
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                      <label className="form-label" style={{ margin: 0, whiteSpace: 'nowrap', fontSize: '0.85rem' }}>
                        Create for
                      </label>
                      <input
                        type="number"
                        className="form-control"
                        min={1}
                        max={90}
                        value={repeatDays}
                        onChange={e => setRepeatDays(Math.max(1, Math.min(90, parseInt(e.target.value) || 1)))}
                        style={{ width: 70 }}
                      />
                      <span style={{ fontSize: '0.85rem', color: '#0369a1' }}>
                        day{repeatDays !== 1 ? 's' : ''} (max 90)
                      </span>
                      {repeatDays > 1 && form.departure_time && (
                        <span style={{ fontSize: '0.78rem', color: '#64748b' }}>
                          —{' '}
                          {new Date(form.departure_time).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                          {' → '}
                          {(() => {
                            const d = new Date(form.departure_time);
                            d.setDate(d.getDate() + repeatDays - 1);
                            return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
                          })()}
                        </span>
                      )}
                    </div>
                    {saving && savingProgress.total > 1 && (
                      <div style={{ marginTop: '0.75rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: '#0369a1', marginBottom: '0.25rem' }}>
                          <span>Creating schedules...</span>
                          <span>{savingProgress.done} / {savingProgress.total}</span>
                        </div>
                        <div style={{ background: '#e0f2fe', borderRadius: 4, height: 6 }}>
                          <div style={{
                            background: '#0284c7', height: 6, borderRadius: 4,
                            width: `${Math.round((savingProgress.done / savingProgress.total) * 100)}%`,
                            transition: 'width 0.2s',
                          }} />
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div style={{ display: 'flex', gap: '1rem' }}>
                  <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={saving}>
                    {saving
                      ? (savingProgress.total > 1
                          ? `Creating ${savingProgress.done}/${savingProgress.total}...`
                          : 'Saving...')
                      : editId
                        ? 'Update Schedule'
                        : repeatDays > 1
                          ? `Create ${repeatDays} Schedules`
                          : 'Create Schedule'
                    }
                  </button>
                  <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)} disabled={saving}>Cancel</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminSchedules;