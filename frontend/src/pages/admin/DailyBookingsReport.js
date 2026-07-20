import React, { useState, useEffect, useRef } from 'react';
import api from '../../api/axios';
import {
  S, KpiCard, Field, Sel, DateIn, FHead, EmptyRow, LoadingRow, ErrRow, Pages,
  fmtINR, daysAgoStr, todayStr, cleanParams, parseReportResponse, triggerDownload, MiniBar,
} from './reportUtils';

const DAILY_DEF = {
  date_from: daysAgoStr(29),
  date_to: todayStr(),
  period: 'day',
  status: '',
  route_id: '',
  user_type: '',
  page_size: '20',
};

const DailyBookingsReport = ({ routes }) => {
  const [filters, setFilters] = useState(DAILY_DEF);
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState('');
  const reqId = useRef(0);

  const loadData = async (pg, snap) => {
    const id = ++reqId.current;
    setLoading(true);
    setError('');
    try {
      const params = cleanParams({ ...snap, page: pg });
      const res = await api.get('/bookings/admin/reports/daily/', { params });
      if (id !== reqId.current) return;
      setData(parseReportResponse(res.data));
      setPage(pg);
    } catch (err) {
      if (id !== reqId.current) return;
      const msg = err?.response?.data?.detail || err?.response?.statusText || err.message || 'Unknown error';
      setError(`Failed to load report: ${msg}`);
      console.error('[DailyReport]', err?.response?.data || err.message);
    } finally {
      if (id === reqId.current) setLoading(false);
    }
  };

  // Load on mount
  useEffect(() => {
    loadData(1, DAILY_DEF);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const onChange = (e) => setFilters((f) => ({ ...f, [e.target.name]: e.target.value }));
  const apply = () => loadData(1, filters);
  const reset = () => { setFilters(DAILY_DEF); loadData(1, DAILY_DEF); };

  const doExport = async (fmt) => {
    setExporting(fmt);
    try {
      const res = await api.get('/bookings/admin/reports/daily/', {
        params: cleanParams({ ...filters, export: fmt }),
        responseType: 'blob',
      });
      const mime = fmt === 'pdf' ? 'application/pdf' : 'text/csv';
      triggerDownload(
        new Blob([res.data], { type: mime }),
        `daily_bookings_${filters.date_from}_to_${filters.date_to}.${fmt}`
      );
    } catch (err) {
      console.error('[DailyReport export]', err.message);
      setError('Export failed. Please try again.');
    } finally {
      setExporting('');
    }
  };

  const kpis = data?.kpis || {};
  const rows = data?.results || [];
  const maxBookings = rows.length ? Math.max(...rows.map((r) => r.bookings || 0)) : 0;

  return (
    <div>
      {/* Filter Panel */}
      <div className="card" style={{ marginBottom: '1.25rem', padding: 0, overflow: 'hidden' }}>
        <FHead title="Daily Bookings Filters" />
        <div style={S.grid}>
          <Field label="Date From">
            <DateIn name="date_from" value={filters.date_from} onChange={onChange} />
          </Field>
          <Field label="Date To">
            <DateIn name="date_to" value={filters.date_to} onChange={onChange} />
          </Field>
          <Field label="Group By">
            <Sel name="period" value={filters.period} onChange={onChange}>
              <option value="day">Daily</option>
              <option value="week">Weekly</option>
              <option value="month">Monthly</option>
            </Sel>
          </Field>
          <Field label="Booking Status">
            <Sel name="status" value={filters.status} onChange={onChange}>
              <option value="">All Statuses</option>
              <option value="confirmed">Confirmed</option>
              <option value="pending">Pending</option>
              <option value="cancelled">Cancelled</option>
              <option value="refunded">Refunded</option>
            </Sel>
          </Field>
          <Field label="Route">
            <Sel name="route_id" value={filters.route_id} onChange={onChange}>
              <option value="">All Routes</option>
              {(routes || []).map((r) => (
                <option key={r.id} value={r.id}>
                  {r.source_city_name} → {r.destination_city_name}
                </option>
              ))}
            </Sel>
          </Field>
          <Field label="User Segment">
            <Sel name="user_type" value={filters.user_type} onChange={onChange}>
              <option value="">All Users</option>
              <option value="new">New Users (1st booking)</option>
              <option value="repeat">Repeat Users</option>
            </Sel>
          </Field>
          <Field label="Rows Per Page">
            <Sel name="page_size" value={filters.page_size} onChange={onChange}>
              <option value="10">10 rows</option>
              <option value="20">20 rows</option>
              <option value="50">50 rows</option>
              <option value="100">100 rows</option>
            </Sel>
          </Field>
        </div>
        <div style={S.bar}>
          <button className="btn btn-primary btn-sm" onClick={apply} disabled={loading}>
            {loading ? '⏳ Loading...' : '🔍 Apply Filters'}
          </button>
          <button style={S.xBtn('#16a34a', !!exporting)} onClick={() => doExport('csv')} disabled={!!exporting || loading}>
            {exporting === 'csv' ? '⏳ Downloading...' : '⬇ CSV'}
          </button>
          <button style={S.xBtn('#7c3aed', !!exporting)} onClick={() => doExport('pdf')} disabled={!!exporting || loading}>
            {exporting === 'pdf' ? '⏳ Downloading...' : '⬇ PDF'}
          </button>
          <button className="btn btn-outline btn-sm" onClick={reset} style={{ marginLeft: 'auto' }}>
            ✕ Reset
          </button>
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div style={S.errBox} role="alert">
          <span>⚠️</span>
          <span>{error}</span>
          <button
            className="btn btn-outline btn-sm"
            style={{ marginLeft: 'auto', borderColor: '#dc2626', color: '#dc2626' }}
            onClick={() => { setError(''); loadData(1, filters); }}
          >
            Retry
          </button>
        </div>
      )}

      {/* KPI Cards */}
      {data && !error && (
        <div style={S.kpiGrid}>
          <KpiCard label="Total Bookings"       value={kpis.total_bookings ?? 0}                                 color="#1e40af" />
          <KpiCard label="Confirmed"            value={kpis.confirmed ?? 0}                                      color="#16a34a" />
          <KpiCard label="Cancelled"            value={kpis.cancelled ?? 0}                                      color="#dc2626" />
          <KpiCard label="Pending"              value={kpis.pending ?? 0}                                        color="#f59e0b" />
          <KpiCard label="Cancellation Rate"    value={`${kpis.cancellation_rate_pct ?? 0}%`}                   color="#f97316" />
          <KpiCard label="Occupancy %"          value={`${kpis.occupancy_pct ?? 0}%`}                           color="#0891b2" />
          <KpiCard label="Avg Seats / Booking"  value={kpis.avg_seats_per_booking ?? 0}                         color="#7c3aed" />
          <KpiCard label="New User Bookings"    value={kpis.new_user_bookings ?? 0}    sub="First-time bookers" color="#0d9488" />
          <KpiCard label="Repeat Bookings"      value={kpis.repeat_user_bookings ?? 0} sub="Returning users"   color="#8b5cf6" />
        </div>
      )}

      {/* Data Table */}
      <div className="card">
        <div className="card-header flex-between">
          <h3 className="card-title">Booking Breakdown by Period</h3>
          {data && !error && (
            <span style={S.pill}>{data.count} row{data.count !== 1 ? 's' : ''}</span>
          )}
        </div>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Period</th>
                <th>Total</th>
                <th>Confirmed</th>
                <th>Cancelled</th>
                <th>Pending</th>
                <th>Seats Sold</th>
                <th>Revenue</th>
                <th>Cancel Rate</th>
                <th style={{ minWidth: 80 }}>Trend</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <LoadingRow cols={9} />
              ) : error ? (
                <ErrRow cols={9} msg="Could not load data. Use Retry above." />
              ) : rows.length ? (
                rows.map((r, i) => {
                  const cancelRate = r.bookings > 0
                    ? ((r.cancelled / r.bookings) * 100).toFixed(1)
                    : '0.0';
                  const hi = parseFloat(cancelRate) > 20;
                  return (
                    <tr key={i}>
                      <td><strong>{r.date || '—'}</strong></td>
                      <td><strong>{r.bookings ?? 0}</strong></td>
                      <td>
                        <span className="badge badge-success">{r.confirmed ?? 0}</span>
                      </td>
                      <td>
                        <span className="badge badge-danger">{r.cancelled ?? 0}</span>
                      </td>
                      <td>
                        <span className="badge badge-warning">{r.pending ?? 0}</span>
                      </td>
                      <td>{r.total_seats ?? 0}</td>
                      <td>
                        <strong style={{ color: '#16a34a' }}>{fmtINR(r.revenue)}</strong>
                      </td>
                      <td>
                        <span style={{ color: hi ? '#dc2626' : '#64748b', fontWeight: hi ? 700 : 400 }}>
                          {cancelRate}%
                        </span>
                      </td>
                      <td>
                        <MiniBar value={r.bookings || 0} max={maxBookings} color="#3b82f6" height={7} />
                      </td>
                    </tr>
                  );
                })
              ) : (
                <EmptyRow cols={9} />
              )}
            </tbody>
          </table>
        </div>
        {data && !error && (
          <div style={{ padding: '0.5rem 1rem 1rem' }}>
            <Pages
              count={data.count}
              page={page}
              pageSize={parseInt(filters.page_size, 10) || 20}
              onPage={(pg) => loadData(pg, filters)}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default DailyBookingsReport;