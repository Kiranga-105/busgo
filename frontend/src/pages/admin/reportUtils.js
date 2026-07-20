import React from 'react';

// ── Formatters ────────────────────────────────────────────────────────────────
export const fmtINR = (n) => `₹${parseFloat(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const todayStr = () => new Date().toISOString().slice(0, 10);
export const daysAgoStr = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
};
export const cleanParams = (obj) => {
  const p = { ...obj };
  Object.keys(p).forEach((k) => {
    if (p[k] === '' || p[k] === undefined || p[k] === null) delete p[k];
  });
  return p;
};
export const triggerDownload = (blob, filename) => {
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
};

// ── Parse DRF paginated report response ───────────────────────────────────────
// Backend: paginator.get_paginated_response({'kpis': kpis, 'results': page})
// → { count, next, previous, results: { kpis: {...}, results: [...] } }
export const parseReportResponse = (res) => {
  if (!res) return { kpis: {}, results: [], count: 0 };

  // DRF-paginated with nested payload
  if (res.results && typeof res.results === 'object' && !Array.isArray(res.results)) {
    return {
      kpis:    res.results.kpis    || {},
      results: Array.isArray(res.results.results) ? res.results.results : [],
      count:   typeof res.count === 'number' ? res.count : (res.results.results || []).length,
    };
  }

  // Direct (non-paginated) or flat array
  return {
    kpis:    res.kpis    || {},
    results: Array.isArray(res.results) ? res.results : [],
    count:   typeof res.count === 'number' ? res.count : 0,
  };
};

// ── Styles ────────────────────────────────────────────────────────────────────
export const S = {
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))',
    gap: '0.9rem',
    padding: '1.1rem 1.25rem',
    background: 'white',
  },
  field: { display: 'flex', flexDirection: 'column', gap: '0.35rem' },
  lbl: {
    fontSize: '0.7rem',
    fontWeight: 700,
    color: '#475569',
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
  },
  // Custom select: white background, border, chevron arrow via CSS clip-path trick
  sel: {
    width: '100%',
    padding: '0.5rem 2.2rem 0.5rem 0.75rem',
    border: '1.5px solid #cbd5e1',
    borderRadius: '7px',
    fontSize: '0.85rem',
    background: 'white',
    color: '#1e293b',
    outline: 'none',
    fontFamily: 'inherit',
    cursor: 'pointer',
    appearance: 'none',
    WebkitAppearance: 'none',
    MozAppearance: 'none',
    backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E")`,
    backgroundRepeat: 'no-repeat',
    backgroundPosition: 'right 0.6rem center',
    backgroundSize: '14px',
    transition: 'border-color 0.15s, box-shadow 0.15s',
  },
  date: {
    width: '100%',
    padding: '0.5rem 0.75rem',
    border: '1.5px solid #cbd5e1',
    borderRadius: '7px',
    fontSize: '0.85rem',
    background: 'white',
    color: '#1e293b',
    outline: 'none',
    fontFamily: 'inherit',
    boxSizing: 'border-box',
    transition: 'border-color 0.15s, box-shadow 0.15s',
  },
  bar: {
    padding: '0.8rem 1.25rem',
    display: 'flex',
    gap: '0.5rem',
    flexWrap: 'wrap',
    alignItems: 'center',
    borderTop: '1px solid #e2e8f0',
    background: '#f8fafc',
  },
  kpiGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
    gap: '0.9rem',
    marginBottom: '1.25rem',
  },
  kpiCard: (c) => ({
    background: 'white',
    borderRadius: '10px',
    padding: '1rem 1.1rem',
    boxShadow: '0 1px 3px rgba(0,0,0,0.07)',
    borderLeft: `4px solid ${c}`,
  }),
  kpiVal: (c) => ({ fontSize: '1.5rem', fontWeight: 800, color: c, lineHeight: 1.1 }),
  kpiLbl: { fontSize: '0.75rem', color: '#64748b', marginTop: '0.3rem', fontWeight: 600 },
  kpiSub: { fontSize: '0.68rem', color: '#94a3b8', marginTop: '0.1rem' },
  xBtn: (c, dis) => ({
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.3rem',
    padding: '0.44rem 0.9rem',
    border: `1.5px solid ${dis ? '#cbd5e1' : c}`,
    borderRadius: '7px',
    background: dis ? '#f8fafc' : 'transparent',
    color: dis ? '#94a3b8' : c,
    fontWeight: 600,
    fontSize: '0.82rem',
    cursor: dis ? 'not-allowed' : 'pointer',
    fontFamily: 'inherit',
    transition: 'all 0.15s',
  }),
  pill: {
    fontSize: '0.78rem',
    color: '#64748b',
    background: '#f1f5f9',
    padding: '0.2rem 0.65rem',
    borderRadius: '9999px',
    fontWeight: 500,
  },
  errBox: {
    background: '#fef2f2',
    border: '1px solid #fecaca',
    borderRadius: '8px',
    padding: '1rem 1.25rem',
    color: '#dc2626',
    fontSize: '0.875rem',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
};

// ── Focus / blur handlers ─────────────────────────────────────────────────────
const onFocus = (e) => {
  e.target.style.borderColor = '#3b82f6';
  e.target.style.boxShadow = '0 0 0 3px rgba(59,130,246,0.15)';
};
const onBlur = (e) => {
  e.target.style.borderColor = '#cbd5e1';
  e.target.style.boxShadow = 'none';
};

// ── Primitive components ──────────────────────────────────────────────────────
export const KpiCard = ({ label, value, color = '#1e40af', sub }) => (
  <div style={S.kpiCard(color)}>
    <div style={S.kpiVal(color)}>{value}</div>
    <div style={S.kpiLbl}>{label}</div>
    {sub && <div style={S.kpiSub}>{sub}</div>}
  </div>
);

export const Field = ({ label, children }) => (
  <div style={S.field}>
    <label style={S.lbl}>{label}</label>
    {children}
  </div>
);

export const Sel = ({ name, value, onChange, children, style }) => (
  <div style={{ position: 'relative' }}>
    <select
      name={name}
      value={value}
      onChange={onChange}
      style={{ ...S.sel, ...style }}
      onFocus={onFocus}
      onBlur={onBlur}
    >
      {children}
    </select>
  </div>
);

export const DateIn = ({ name, value, onChange }) => (
  <input
    type="date"
    name={name}
    value={value}
    onChange={onChange}
    style={S.date}
    onFocus={onFocus}
    onBlur={onBlur}
  />
);

export const EmptyRow = ({ cols }) => (
  <tr>
    <td
      colSpan={cols}
      style={{ textAlign: 'center', padding: '3rem 1rem', color: '#94a3b8', fontSize: '0.88rem' }}
    >
      No data found for the selected filters
    </td>
  </tr>
);

export const LoadingRow = ({ cols }) => (
  <tr>
    <td colSpan={cols} style={{ textAlign: 'center', padding: '2.5rem', color: '#94a3b8' }}>
      <span style={{ fontSize: '0.88rem' }}>⏳ Loading report data...</span>
    </td>
  </tr>
);

export const ErrRow = ({ cols, msg }) => (
  <tr>
    <td
      colSpan={cols}
      style={{ textAlign: 'center', padding: '2.5rem', color: '#dc2626', fontSize: '0.88rem' }}
    >
      ⚠️ {msg || 'Failed to load data. Please try again.'}
    </td>
  </tr>
);

export const FHead = ({ title = 'Filter Report' }) => (
  <div
    style={{
      padding: '0.75rem 1.25rem',
      background: 'linear-gradient(135deg, #1e40af 0%, #3b82f6 100%)',
      borderBottom: '1px solid #1e40af',
      display: 'flex',
      alignItems: 'center',
      gap: '0.5rem',
    }}
  >
    <span style={{ fontSize: '1rem' }}>🔍</span>
    <strong style={{ fontSize: '0.88rem', color: 'white', letterSpacing: '0.02em' }}>{title}</strong>
  </div>
);

export const Pages = ({ count, page, pageSize, onPage }) => {
  const total = Math.max(1, Math.ceil(count / pageSize));
  if (total <= 1) return null;
  const delta = 3;
  const range = [];
  for (let i = Math.max(1, page - delta); i <= Math.min(total, page + delta); i++) range.push(i);
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '0.5rem',
        marginTop: '0.75rem',
        padding: '0.5rem 0',
        borderTop: '1px solid #e2e8f0',
      }}
    >
      <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
        Page <strong>{page}</strong> / <strong>{total}</strong> &middot; {count} row{count !== 1 ? 's' : ''}
      </span>
      <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
        <button className="btn btn-outline btn-sm" onClick={() => onPage(1)} disabled={page === 1}>«</button>
        <button className="btn btn-outline btn-sm" onClick={() => onPage(page - 1)} disabled={page === 1}>‹ Prev</button>
        {range[0] > 1 && <span style={{ alignSelf: 'center', color: '#94a3b8', padding: '0 0.2rem' }}>…</span>}
        {range.map((pg) => (
          <button
            key={pg}
            className={`btn btn-sm ${pg === page ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => onPage(pg)}
          >
            {pg}
          </button>
        ))}
        {range[range.length - 1] < total && (
          <span style={{ alignSelf: 'center', color: '#94a3b8', padding: '0 0.2rem' }}>…</span>
        )}
        <button className="btn btn-outline btn-sm" onClick={() => onPage(page + 1)} disabled={page === total}>Next ›</button>
        <button className="btn btn-outline btn-sm" onClick={() => onPage(total)} disabled={page === total}>»</button>
      </div>
    </div>
  );
};

// ── Bar chart component (pure CSS) ───────────────────────────────────────────
export const MiniBar = ({ value, max, color = '#3b82f6', height = 6 }) => {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div style={{ background: '#e2e8f0', borderRadius: '9999px', height, overflow: 'hidden', minWidth: 60 }}>
      <div
        style={{
          width: `${pct}%`,
          height: '100%',
          background: color,
          borderRadius: '9999px',
          transition: 'width 0.4s ease',
        }}
      />
    </div>
  );
};