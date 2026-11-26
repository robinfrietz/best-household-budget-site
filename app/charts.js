// charts.js — SVG donut and bar charts for AnggaranKu, drawn from live budget data.
// No library: plain SVG built with string templates, so the first load stays small.

import { formatCompact, formatPercent } from './format.js';

const PALETTE = ['#0e7c66', '#f2a541', '#3b82c4', '#8b5cf6', '#e4572e', '#2a9d8f', '#e9c46a', '#457b9d', '#c77dff', '#6c757d'];

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function arcPath(cx, cy, rOuter, rInner, startAngle, endAngle) {
  const startOuter = polarToCartesian(cx, cy, rOuter, startAngle);
  const endOuter = polarToCartesian(cx, cy, rOuter, endAngle);
  const startInner = polarToCartesian(cx, cy, rInner, endAngle);
  const endInner = polarToCartesian(cx, cy, rInner, startAngle);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;
  return [
    `M ${startOuter.x.toFixed(2)} ${startOuter.y.toFixed(2)}`,
    `A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${endOuter.x.toFixed(2)} ${endOuter.y.toFixed(2)}`,
    `L ${startInner.x.toFixed(2)} ${startInner.y.toFixed(2)}`,
    `A ${rInner} ${rInner} 0 ${largeArc} 0 ${endInner.x.toFixed(2)} ${endInner.y.toFixed(2)}`,
    'Z',
  ].join(' ');
}

// Renders a donut chart into `container`. items: [{label, value}]. Returns legend HTML separately.
export function renderDonut(container, items, centerLabel) {
  const total = items.reduce((sum, item) => sum + Math.max(0, item.value), 0);
  if (total <= 0) {
    container.innerHTML = '<p class="chart-empty">Isi pendapatan dan pengeluaran untuk melihat grafik alokasi.</p>';
    return;
  }
  const size = 220;
  const cx = size / 2;
  const cy = size / 2;
  const rOuter = 100;
  const rInner = 62;
  let angle = 0;
  const slices = items
    .filter((item) => item.value > 0)
    .map((item, index) => {
      const sweep = (item.value / total) * 360;
      const path = arcPath(cx, cy, rOuter, rInner, angle, angle + sweep);
      angle += sweep;
      const color = PALETTE[index % PALETTE.length];
      return `<path d="${path}" fill="${color}" stroke="#ffffff" stroke-width="2"><title>${escapeHtml(item.label)}: ${formatPercent((item.value / total) * 100)}</title></path>`;
    })
    .join('');
  container.innerHTML = `
    <svg viewBox="0 0 ${size} ${size}" role="img" aria-label="Grafik donat alokasi anggaran" class="donut-svg">
      ${slices}
      <text x="${cx}" y="${cy - 8}" text-anchor="middle" class="donut-center-value">${escapeHtml(centerLabel.value)}</text>
      <text x="${cx}" y="${cy + 14}" text-anchor="middle" class="donut-center-label">${escapeHtml(centerLabel.label)}</text>
    </svg>`;
}

export function renderDonutLegend(container, items) {
  const total = items.reduce((sum, item) => sum + Math.max(0, item.value), 0);
  if (total <= 0) {
    container.innerHTML = '';
    return;
  }
  container.innerHTML = items
    .filter((item) => item.value > 0)
    .map((item, index) => {
      const pct = (item.value / total) * 100;
      return `<li><span class="legend-dot" style="background:${PALETTE[index % PALETTE.length]}"></span><span class="legend-name">${escapeHtml(item.label)}</span><span class="legend-value">${formatCompact(item.value)} · ${formatPercent(pct)}</span></li>`;
    })
    .join('');
}

// Horizontal bars comparing actual buckets against a target rule (e.g. 50/30/20).
export function renderRuleBars(container, rows) {
  container.innerHTML = rows
    .map((row) => {
      const actual = Math.min(100, Math.max(0, row.actualPct));
      const target = Math.min(100, Math.max(0, row.targetPct));
      const over = row.actualPct > row.targetPct + 2;
      const under = row.actualPct < row.targetPct - 2;
      const status = over ? 'di atas target' : under ? 'di bawah target' : 'sesuai target';
      return `
        <div class="rule-row">
          <div class="rule-head"><span class="rule-name">${escapeHtml(row.label)}</span><span class="rule-nums">${formatPercent(row.actualPct)} dari target ${formatPercent(row.targetPct, 0)} · ${status}</span></div>
          <div class="rule-track"><div class="rule-fill ${over ? 'over' : 'ok'}" style="width:${actual}%"></div><div class="rule-marker" style="left:${target}%"></div></div>
        </div>`;
    })
    .join('');
}

function escapeHtml(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
