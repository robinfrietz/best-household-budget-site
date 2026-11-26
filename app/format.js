// format.js — number and currency formatting helpers for AnggaranKu.
// All money is stored as plain numbers (rupiah) and only formatted for display.

const rupiahFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat('id-ID', {
  maximumFractionDigits: 0,
});

export function formatRupiah(value) {
  const n = Number.isFinite(value) ? Math.round(value) : 0;
  return rupiahFormatter.format(n);
}

export function formatNumber(value) {
  const n = Number.isFinite(value) ? Math.round(value) : 0;
  return numberFormatter.format(n);
}

export function formatPercent(value, digits = 1) {
  const n = Number.isFinite(value) ? value : 0;
  return n.toFixed(digits).replace('.', ',') + '%';
}

// Parse a user-typed amount: accepts "12.500.000", "12500000", "Rp 1.500.000".
export function parseAmount(text) {
  if (text === null || text === undefined) return 0;
  const cleaned = String(text).replace(/[^0-9,-]/g, '').replace(/\./g, '').replace(',', '.');
  const n = Number(cleaned);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

// Compact display for chart labels, e.g. 12500000 -> "12,5 jt".
export function formatCompact(value) {
  const n = Number.isFinite(value) ? value : 0;
  if (Math.abs(n) >= 1_000_000_000) return (n / 1_000_000_000).toFixed(1).replace('.', ',') + ' M';
  if (Math.abs(n) >= 1_000_000) return (n / 1_000_000).toFixed(1).replace('.', ',') + ' jt';
  if (Math.abs(n) >= 1_000) return (n / 1_000).toFixed(0) + ' rb';
  return String(Math.round(n));
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}
