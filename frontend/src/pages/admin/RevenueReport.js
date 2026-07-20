import React, { useState, useEffect, useRef } from 'react';
import api from '../../api/axios';
import {
  S, KpiCard, Field, Sel, DateIn, FHead, EmptyRow, LoadingRow, ErrRow, Pages,
  fmtINR, daysAgoStr, todayStr, cleanParams, parseReportResponse, triggerDownload, MiniBar,
} from './reportUtils';

const METHOD_META = {
  upi:         { label: 'UPI',         color: '#16a34a' },
  card:        { label: 'Card',        color: '#1e40af' },
  wallet:      { label: 'Wallet',      color: '#f97316' },
  net_banking: { label: 'Net Banking', color: '#7c3aed' },
  mock:        { label: 'Mock (Test)', color: '#64748b' },
};

const REVENUE_DEF = {
  date_from: daysAgoStr(29),
  date_to: todayStr(),
  period: 'day',
  route_id: '',
  payment_method: '',
  include_refunds: 'false',
  page_size: '20',
};

const RevenueReport = ({ routes }) => {
  const [filters, setFilters] = useState(REVENUE_DEF);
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
      const res = await api.get('/bookings/admin/reports/revenue/', { params });
      if (id !== reqId.current) return;
      setData(parseReportResponse(res.data));
      setPage(pg);
    } catch (err) {
      if (id !== reqId.current) return;
      const msg = err?.response?.data?.detail || err?.response?.statusText || err.message || 'Unknown error';
      setError(`Failed to load report: ${msg}`);
      console.error('[RevenueReport]', err?.response?.data || err.message);
    } finally {
      if (id === reqId.current) setLoading(false);
    }
  };

  useEffect(() => {
    loadData(1, REVENUE_DEF);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const onChange = (e) => setFilters((f) => ({ ...f, [e.target.name]: e.target.value }));
  const apply = () => loadData(1, filters);
  const reset = () => { setFilters(REVENUE_DEF); loadData(1, REVENUE_DEF); };

  const doExport = async (fmt) => {
    setExporting(fmt);
    try {
      const res = await api.get('/bookings/admin/reports/revenue/', {
        params: cleanParams({ ...filters, export: fmt }),
        responseType: 'blob',
      });
      const mime = fmt === 'pdf' ? 'application/pdf' : 'text/csv';
      triggerDownload(
        new Blob([res.data], { type: mime }),
        `revenue_report_${filters.date_from}_to_${filters.date_to}.${fmt}`
      );
    } catch (err) {
      console.error('[RevenueReport export]', err.message);
      setError('Export failed. Please try again.');
    } finally {
      setExporting('');
    }
  };

  const kpis = data?.kpis || {};
  const methods = kpis.payment_methods || {};
  const rows = data?.results || [];
  const showRef = filters.include_refunds === 'true';
  const colCount = showRef ? 10 : 9;
  const maxRevenue = rows.length ? Math.max(...rows.map((r) => r.revenue || 0)) : 0;

  return (
    <div>
      {/* Filter Panel */}
      <div className="card" style={{ marginBottom: '1.25rem', padding: 0, overflow: 'hidden' }}>
        <FHead title="Revenue Report Filters" />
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
              <option value="quarter">Quarterly</option>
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
          <Field label="Payment Method">
            <Sel name="payment_method" value={filters.payment_method} onChange={onChange}>
              <option value="">All Methods</option>
              <option value="upi">UPI</option>
              <option value="card">Card</option>
              <option value="wallet">Wallet</option>
              <option value="net_banking">Net Banking</option>
              <option value="mock">Mock (Test)</option>
            </Sel>
          </Field>
          <Field label="Refunds">
            <Sel name="include_refunds" value={filters.include_refunds} onChange={onChange}>
              <option value="false">Exclude Refunds</option>
              <option value="true">Include Refunds</option>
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
          <KpiCard label="Total Revenue"      value={fmtINR(kpis.total_revenue)}        color="#16a34a" />
          <KpiCard label="Refunded Amount"    value={fmtINR(kpis.refunded_amount)}      color="#dc2626" />
          <KpiCard label="Net Revenue"        value={fmtINR(kpis.net_revenue)}          color="#7c3aed" />
          <KpiCard label="Transactions"       value={kpis.total_transactions ?? 0}      color="#1e40af" />
          <KpiCard label="Avg Booking Value"  value={fmtINR(kpis.avg_booking_value)}   color="#0891b2" />
          <KpiCard label="Avg Revenue / Bus"  value={fmtINR(kpis.avg_revenue_per_bus)} color="#f97316" />
        </div>
      )}

      {/* Payment Method Breakdown */}
      {data && !error && Object.keys(methods).length > 0 && (
        <div className="card" style={{ marginBottom: '1.25rem' }}>
          <div className="card-header">
            <h3 className="card-title">💳 Payment Method Breakdown</h3>
          </div>
          <div style={{ padding: '0.25rem 0' }}>
            {Object.entries(methods).map(([method, d]) => {
              const meta = METHOD_META[method] || { label: method, color: '#64748b' };
              return (
                <div
                  key={method}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '120px 90px 160px 55px 1fr',
                    alignItems: 'center',
                    gap: '1rem',
                    padding: '0.65rem 1.25rem',
                    borderBottom: '1px solid #f1f5f9',
                  }}
                >
                  <span
                    style={{
                      fontWeight: 700,
                      color: meta.color,
                      fontSize: '0.84rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                    }}
                  >
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        background: meta.color,
                        display: 'inline-block',
                        flexShrink: 0,
                      }}
                    />
                    {meta.label}
                  </span>
                  <span style={{ color: '#64748b', fontSize: '0.84rem' }}>
                    {d.count} txn{d.count !== 1 ? 's' : ''}
                  </span>
                  <strong style={{ color: '#1e293b', fontSize: '0.9rem' }}>{fmtINR(d.amount)}</strong>
                  <span style={{ color: '#64748b', fontSize: '0.82rem', fontWeight: 600 }}>{d.pct}%</span>
                  <MiniBar value={d.pct} max={100} color={meta.color} height={8} />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Revenue Table */}
      <div className="card">
        <div className="card-header flex-between">
          <h3 className="card-title">Revenue Breakdown by Period</h3>
          {data && !error && (
            <span style={S.pill}>{data.count} row{data.count !== 1 ? 's' : ''}</span>
          )}
        </div>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Period</th>
                <th>Revenue</th>
                <th>Txns</th>
                <th>Avg Value</th>
                <th>UPI</th>
                <th>Card</th>
                <th>Wallet</th>
                <th>Net Banking</th>
                <th>Mock</th>
                {showRef && <th>Refunds</th>}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <LoadingRow cols={colCount} />
              ) : error ? (
                <ErrRow cols={colCount} msg="Could not load data. Use Retry above." />
              ) : rows.length ? (
                rows.map((r, i) => (
                  <tr key={i}>
                    <td>
                      <strong>{r.date || '—'}</strong>
                      <MiniBar value={r.revenue || 0} max={maxRevenue} color="#16a34a" height={4} />
                    </td>
                    <td>
                      <strong style={{ color: '#16a34a' }}>{fmtINR(r.revenue)}</strong>
                    </td>
                    <td>{r.transactions ?? 0}</td>
                    <td>{fmtINR(r.avg_value)}</td>
                    <td style={{ color: '#16a34a' }}>{fmtINR(r.upi)}</td>
                    <td style={{ color: '#1e40af' }}>{fmtINR(r.card)}</td>
                    <td style={{ color: '#f97316' }}>{fmtINR(r.wallet)}</td>
                    <td style={{ color: '#7c3aed' }}>{fmtINR(r.net_banking)}</td>
                    <td style={{ color: '#64748b' }}>{fmtINR(r.mock)}</td>
                    {showRef && (
                      <td>
                        <span style={{ color: '#dc2626' }}>{fmtINR(r.refunds)}</span>
                      </td>
                    )}
                  </tr>
                ))
              ) : (
                <EmptyRow cols={colCount} />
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

export default RevenueReport;