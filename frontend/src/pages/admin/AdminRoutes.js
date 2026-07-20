import React, { useState, useEffect } from 'react';
import { AdminSidebar } from './AdminDashboard';
import api from '../../api/axios';
import toast from 'react-hot-toast';

const AdminRoutes = () => {
  const [activeTab, setActiveTab] = useState('cities');
  const [cities, setCities] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState('city'); // 'city' | 'route'
  const [editId, setEditId] = useState(null);
  const [cityForm, setCityForm] = useState({ name: '', state: '', is_active: true });
  const [routeForm, setRouteForm] = useState({
    source_city: '', destination_city: '', distance_km: '', estimated_duration_minutes: '', is_active: true
  });
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  const loadData = () => {
    setLoading(true);
    Promise.all([
      api.get('/routes/cities/').then(r => r.data),
      api.get('/routes/').then(r => r.data),
    ]).then(([citiesRes, routesRes]) => {
      setCities(citiesRes.results || citiesRes);
      setRoutes(routesRes.results || routesRes);
    }).catch(() => toast.error('Failed to load data'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadData(); }, []);

  const openCityModal = (city = null) => {
    setModalType('city');
    setEditId(city?.id || null);
    setCityForm(city ? { name: city.name, state: city.state, is_active: city.is_active } : { name: '', state: '', is_active: true });
    setShowModal(true);
  };

  const openRouteModal = (route = null) => {
    setModalType('route');
    setEditId(route?.id || null);
    setRouteForm(route ? {
      source_city: route.source_city, destination_city: route.destination_city,
      distance_km: route.distance_km || '', estimated_duration_minutes: route.estimated_duration_minutes || '',
      is_active: route.is_active
    } : { source_city: '', destination_city: '', distance_km: '', estimated_duration_minutes: '', is_active: true });
    setShowModal(true);
  };

  const handleSaveCity = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editId) {
        await api.patch(`/routes/cities/${editId}/`, cityForm);
        toast.success('City updated');
      } else {
        await api.post('/routes/cities/', cityForm);
        toast.success('City created');
      }
      setShowModal(false);
      loadData();
    } catch (err) {
      toast.error(Object.values(err.response?.data || {}).flat().join(', ') || 'Failed to save');
    } finally { setSaving(false); }
  };

  const handleSaveRoute = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editId) {
        await api.patch(`/routes/${editId}/`, routeForm);
        toast.success('Route updated');
      } else {
        await api.post('/routes/', routeForm);
        toast.success('Route created');
      }
      setShowModal(false);
      loadData();
    } catch (err) {
      toast.error(Object.values(err.response?.data || {}).flat().join(', ') || 'Failed to save');
    } finally { setSaving(false); }
  };

  const handleDeleteCity = async (id) => {
    if (!window.confirm('Delete this city?')) return;
    try { await api.delete(`/routes/cities/${id}/`); loadData(); toast.success('City deleted'); }
    catch { toast.error('Failed to delete city'); }
  };

  const handleDeleteRoute = async (id) => {
    if (!window.confirm('Delete this route?')) return;
    try { await api.delete(`/routes/${id}/`); loadData(); toast.success('Route deleted'); }
    catch { toast.error('Failed to delete route'); }
  };

  const filteredCities = cities.filter(c => {
    if (!search) return true;
    const q = search.toLowerCase();
    return c.name?.toLowerCase().includes(q) || c.state?.toLowerCase().includes(q);
  });

  const filteredRoutes = routes.filter(r => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      r.source_city_name?.toLowerCase().includes(q) ||
      r.destination_city_name?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="admin-layout">
      <AdminSidebar />
      <div className="admin-content">
        <div className="flex-between mb-3" style={{ alignItems: 'flex-end' }}>
          <h1 className="page-title" style={{ margin: 0 }}>Routes & Cities</h1>
          <input
            className="form-control"
            style={{ fontSize: '0.85rem', padding: '0.45rem 0.75rem', width: 210 }}
            placeholder="Search cities or routes..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem' }}>
          {['cities', 'routes'].map(t => (
            <button key={t} className={`btn ${activeTab === t ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => { setActiveTab(t); setSearch(''); }}>
              {t === 'cities' ? `🏙️ Cities (${cities.length})` : `🗺️ Routes (${routes.length})`}
            </button>
          ))}
        </div>

        {loading ? <div className="loading">Loading...</div> : (
          <>
            {/* Cities Tab */}
            {activeTab === 'cities' && (
              <div className="card">
                <div className="flex-between card-header">
                  <h3 className="card-title">Cities ({filteredCities.length}{search ? ` of ${cities.length}` : ''})</h3>
                  <button className="btn btn-primary btn-sm" onClick={() => openCityModal()}>+ Add City</button>
                </div>
                <div className="table-wrapper">
                  <table>
                    <thead><tr><th>Name</th><th>State</th><th>Status</th><th>Actions</th></tr></thead>
                    <tbody>
                      {filteredCities.map(c => (
                        <tr key={c.id}>
                          <td style={{ fontWeight: 600 }}>{c.name}</td>
                          <td>{c.state}</td>
                          <td><span className={`badge ${c.is_active ? 'badge-success' : 'badge-secondary'}`}>{c.is_active ? 'Active' : 'Inactive'}</span></td>
                          <td>
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                              <button className="btn btn-outline btn-sm" onClick={() => openCityModal(c)}>Edit</button>
                              <button className="btn btn-danger btn-sm" onClick={() => handleDeleteCity(c.id)}>Delete</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Routes Tab */}
            {activeTab === 'routes' && (
              <div className="card">
                <div className="flex-between card-header">
                  <h3 className="card-title">Routes ({filteredRoutes.length}{search ? ` of ${routes.length}` : ''})</h3>
                  <button className="btn btn-primary btn-sm" onClick={() => openRouteModal()}>+ Add Route</button>
                </div>
                <div className="table-wrapper">
                  <table>
                    <thead><tr><th>Source</th><th>Destination</th><th>Distance</th><th>Duration</th><th>Status</th><th>Actions</th></tr></thead>
                    <tbody>
                      {filteredRoutes.map(r => (
                        <tr key={r.id}>
                          <td style={{ fontWeight: 600 }}>{r.source_city_name}</td>
                          <td>{r.destination_city_name}</td>
                          <td>{r.distance_km ? `${r.distance_km} km` : '-'}</td>
                          <td>{r.estimated_duration_minutes ? `${Math.floor(r.estimated_duration_minutes/60)}h ${r.estimated_duration_minutes%60}m` : '-'}</td>
                          <td><span className={`badge ${r.is_active ? 'badge-success' : 'badge-secondary'}`}>{r.is_active ? 'Active' : 'Inactive'}</span></td>
                          <td>
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                              <button className="btn btn-outline btn-sm" onClick={() => openRouteModal(r)}>Edit</button>
                              <button className="btn btn-danger btn-sm" onClick={() => handleDeleteRoute(r.id)}>Delete</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}

        {/* Modals */}
        {showModal && (
          <div className="modal-overlay" onClick={() => setShowModal(false)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h3>{editId ? 'Edit' : 'Create'} {modalType === 'city' ? 'City' : 'Route'}</h3>
                <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
              </div>

              {modalType === 'city' ? (
                <form onSubmit={handleSaveCity}>
                  <div className="form-group"><label className="form-label">City Name</label>
                    <input className="form-control" value={cityForm.name} onChange={e => setCityForm({...cityForm, name: e.target.value})} required /></div>
                  <div className="form-group"><label className="form-label">State</label>
                    <input className="form-control" value={cityForm.state} onChange={e => setCityForm({...cityForm, state: e.target.value})} required /></div>
                  <div className="form-group">
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                      <input type="checkbox" checked={cityForm.is_active} onChange={e => setCityForm({...cityForm, is_active: e.target.checked})} />
                      Active
                    </label>
                  </div>
                  <div style={{ display: 'flex', gap: '1rem' }}>
                    <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={saving}>{saving ? 'Saving...' : 'Save City'}</button>
                    <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleSaveRoute}>
                  <div className="form-group"><label className="form-label">Source City</label>
                    <select className="form-control" value={routeForm.source_city} onChange={e => setRouteForm({...routeForm, source_city: e.target.value})} required>
                      <option value="">Select City</option>
                      {cities.map(c => <option key={c.id} value={c.id}>{c.name}, {c.state}</option>)}
                    </select></div>
                  <div className="form-group"><label className="form-label">Destination City</label>
                    <select className="form-control" value={routeForm.destination_city} onChange={e => setRouteForm({...routeForm, destination_city: e.target.value})} required>
                      <option value="">Select City</option>
                      {cities.map(c => <option key={c.id} value={c.id}>{c.name}, {c.state}</option>)}
                    </select></div>
                  <div className="form-row">
                    <div className="form-group"><label className="form-label">Distance (km)</label>
                      <input type="number" className="form-control" value={routeForm.distance_km} onChange={e => setRouteForm({...routeForm, distance_km: e.target.value})} /></div>
                    <div className="form-group"><label className="form-label">Duration (mins)</label>
                      <input type="number" className="form-control" value={routeForm.estimated_duration_minutes} onChange={e => setRouteForm({...routeForm, estimated_duration_minutes: e.target.value})} /></div>
                  </div>
                  <div className="form-group">
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                      <input type="checkbox" checked={routeForm.is_active}
                        onChange={e => setRouteForm({...routeForm, is_active: e.target.checked})} />
                      Active
                    </label>
                  </div>
                  <div style={{ display: 'flex', gap: '1rem' }}>
                    <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={saving}>{saving ? 'Saving...' : 'Save Route'}</button>
                    <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminRoutes;