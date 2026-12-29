// Formatting by metric unit (mirrors backend MetricValue units):
// ratio = fraction shown as %, pct = already percent, pp = percentage points,
// x = multiple, usd = dollars, years.
export function fmtValue(value, unit) {
  if (value === null || value === undefined || value === '') return '—';
  const v = Number(value);
  if (!Number.isFinite(v)) return '—';
  switch (unit) {
    case 'ratio':
      return `${(v * 100).toFixed(1)}%`;
    case 'pct':
      return `${v >= 0 ? '+' : ''}${v.toFixed(1)}%`;
    case 'pp':
      return `${v >= 0 ? '+' : ''}${v.toFixed(1)} pp`;
    case 'x':
      return `${v.toFixed(2)}×`;
    case 'usd':
      return fmtUsd(v);
    case 'years':
      return `${v.toFixed(1)} yr`;
    default:
      return v.toFixed(2);
  }
}

export function fmtUsd(v) {
  const a = Math.abs(v);
  if (a >= 1e12) return `$${(v / 1e12).toFixed(2)}T`;
  if (a >= 1e9) return `$${(v / 1e9).toFixed(2)}B`;
  if (a >= 1e6) return `$${(v / 1e6).toFixed(1)}M`;
  return `$${v.toFixed(2)}`;
}

export function fmtPct(v, digits = 1) {
  if (v === null || v === undefined || !Number.isFinite(Number(v))) return '—';
  return `${(Number(v) * 100).toFixed(digits)}%`;
}

export function fmtScore(v) {
  return v === null || v === undefined ? '—' : Number(v).toFixed(1);
}

export function fmtDateTime(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString();
}

export const RULE_LABELS = {
  VALUATION_QUALITY: 'Valuation / quality',
  PRICE_ESTIMATE_DIVERGENCE: 'Price vs estimates divergence',
  MULTIPLE_COMPRESSION: 'Multiple compression',
  VALUE_TRAP_RISK: 'Possible value trap',
  WATCHLIST_CHANGE: 'Watchlist change',
};
