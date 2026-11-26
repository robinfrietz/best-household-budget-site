// budget.js — the interactive household budget calculator on index.html.
// State lives in memory and is mirrored to localStorage so a refresh keeps the numbers.

import { formatNumber, formatPercent, formatRupiah, parseAmount } from './format.js';
import { renderDonut, renderDonutLegend, renderRuleBars } from './charts.js';

const STORAGE_KEY = 'anggaranku-budget-v1';

const TYPE_LABELS = { need: 'Kebutuhan', want: 'Keinginan', save: 'Tabungan & investasi' };

const DEFAULT_STATE = {
  income: 12500000,
  otherIncome: 500000,
  rows: [
    { name: 'Sewa / cicilan rumah', amount: 3000000, type: 'need' },
    { name: 'Belanja dapur & makanan', amount: 2800000, type: 'need' },
    { name: 'Listrik, air, internet', amount: 950000, type: 'need' },
    { name: 'Transportasi & bensin', amount: 1100000, type: 'need' },
    { name: 'Asuransi & kesehatan', amount: 650000, type: 'need' },
    { name: 'Makan di luar & hiburan', amount: 1200000, type: 'want' },
    { name: 'Belanja & langganan', amount: 800000, type: 'want' },
    { name: 'Tabungan & investasi', amount: 2000000, type: 'save' },
  ],
};

const PRESETS = {
  young: {
    label: 'Keluarga muda',
    income: 12500000,
    otherIncome: 500000,
    rows: DEFAULT_STATE.rows,
  },
  single: {
    label: 'Profesional lajang',
    income: 9000000,
    otherIncome: 0,
    rows: [
      { name: 'Sewa kos / apartemen', amount: 2000000, type: 'need' },
      { name: 'Makanan & dapur', amount: 1800000, type: 'need' },
      { name: 'Transportasi', amount: 700000, type: 'need' },
      { name: 'Internet & pulsa', amount: 350000, type: 'need' },
      { name: 'Makan di luar & kopi', amount: 900000, type: 'want' },
      { name: 'Hiburan & langganan', amount: 450000, type: 'want' },
      { name: 'Tabungan & investasi', amount: 2000000, type: 'save' },
    ],
  },
  family: {
    label: 'Keluarga dengan anak',
    income: 18000000,
    otherIncome: 1500000,
    rows: [
      { name: 'Cicilan rumah', amount: 4500000, type: 'need' },
      { name: 'Belanja dapur', amount: 4200000, type: 'need' },
      { name: 'Sekolah & les anak', amount: 2000000, type: 'need' },
      { name: 'Listrik, air, internet', amount: 1300000, type: 'need' },
      { name: 'Transportasi', amount: 1500000, type: 'need' },
      { name: 'Asuransi & kesehatan', amount: 1000000, type: 'need' },
      { name: 'Liburan & hiburan keluarga', amount: 1500000, type: 'want' },
      { name: 'Tabungan & dana darurat', amount: 3000000, type: 'save' },
    ],
  },
};

let state = loadState();

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.rows)) return parsed;
    }
  } catch {
    // storage unavailable (private mode): fall back to defaults
  }
  return structuredClone(DEFAULT_STATE);
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore: the calculator still works without persistence
  }
}

function totals() {
  const income = state.income + state.otherIncome;
  const spent = state.rows.reduce((sum, row) => sum + row.amount, 0);
  const byType = { need: 0, want: 0, save: 0 };
  for (const row of state.rows) byType[row.type] = (byType[row.type] ?? 0) + row.amount;
  return { income, spent, remaining: income - spent, byType };
}

function renderRows() {
  const tbody = document.getElementById('expense-rows');
  tbody.innerHTML = state.rows
    .map(
      (row, index) => `
      <tr>
        <td><input class="cell-input name-input" type="text" value="${escapeAttr(row.name)}" data-index="${index}" data-field="name" aria-label="Nama kategori"></td>
        <td>
          <select class="cell-select" data-index="${index}" data-field="type" aria-label="Jenis pengeluaran">
            ${Object.entries(TYPE_LABELS)
              .map(([value, label]) => `<option value="${value}" ${value === row.type ? 'selected' : ''}>${label}</option>`)
              .join('')}
          </select>
        </td>
        <td class="num"><input class="cell-input amount-input" type="text" inputmode="numeric" value="${formatNumber(row.amount)}" data-index="${index}" data-field="amount" aria-label="Jumlah rupiah"></td>
        <td class="num pct-cell" data-pct="${index}">–</td>
        <td><button type="button" class="row-remove" data-remove="${index}" aria-label="Hapus baris ${escapeAttr(row.name)}">Hapus</button></td>
      </tr>`,
    )
    .join('');
}

function renderSummary() {
  const t = totals();
  const savingsRate = t.income > 0 ? (t.byType.save / t.income) * 100 : 0;
  const spentPct = t.income > 0 ? (t.spent / t.income) * 100 : 0;

  document.getElementById('sum-income').textContent = formatRupiah(t.income);
  document.getElementById('sum-spent').textContent = formatRupiah(t.spent);
  document.getElementById('sum-remaining').textContent = formatRupiah(t.remaining);
  document.getElementById('sum-remaining-note').textContent =
    t.remaining >= 0
      ? `${formatPercent(100 - spentPct)} dari pendapatan belum teralokasi — arahkan ke tabungan atau tujuan lain.`
      : `Pengeluaran melebihi pendapatan sebesar ${formatRupiah(-t.remaining)}. Kurangi kategori keinginan dulu.`;
  document.getElementById('sum-savings-rate').textContent = formatPercent(savingsRate);
  document.getElementById('sum-savings-note').textContent =
    savingsRate >= 20
      ? 'Rasio tabungan sehat (target 50/30/20 adalah 20%).'
      : savingsRate >= 10
        ? 'Sudah menabung, tetapi masih di bawah target 20%.'
        : 'Rasio tabungan rendah — coba naikkan bertahap, mulai dari 10%.';
  document.getElementById('sum-needs').textContent = formatRupiah(t.byType.need);
  document.getElementById('sum-wants').textContent = formatRupiah(t.byType.want);
  document.getElementById('sum-saves').textContent = formatRupiah(t.byType.save);

  // Per-row share of income
  state.rows.forEach((row, index) => {
    const cell = document.querySelector(`[data-pct="${index}"]`);
    if (cell) cell.textContent = t.income > 0 ? formatPercent((row.amount / t.income) * 100) : '–';
  });

  renderDonut(
    document.getElementById('donut-chart'),
    state.rows.map((row) => ({ label: row.name, value: row.amount })),
    { value: formatRupiah(t.spent), label: 'total alokasi' },
  );
  renderDonutLegend(
    document.getElementById('donut-legend'),
    state.rows.map((row) => ({ label: row.name, value: row.amount })),
  );

  renderRuleBars(document.getElementById('rule-bars'), [
    { label: 'Kebutuhan (target 50%)', actualPct: t.income > 0 ? (t.byType.need / t.income) * 100 : 0, targetPct: 50 },
    { label: 'Keinginan (target 30%)', actualPct: t.income > 0 ? (t.byType.want / t.income) * 100 : 0, targetPct: 30 },
    { label: 'Tabungan & investasi (target 20%)', actualPct: savingsRate, targetPct: 20 },
  ]);

  const verdict = document.getElementById('budget-verdict');
  if (t.remaining < 0) {
    verdict.textContent = 'Anggaran minus: pengeluaran lebih besar dari pendapatan.';
    verdict.className = 'verdict bad';
  } else if (savingsRate >= 20 && t.byType.need / t.income <= 0.55) {
    verdict.textContent = 'Anggaran seimbang: kebutuhan terkendali dan tabungan mencapai target.';
    verdict.className = 'verdict good';
  } else {
    verdict.textContent = 'Anggaran berjalan, tetapi masih ada ruang perbaikan — lihat perbandingan 50/30/20 di bawah.';
    verdict.className = 'verdict warn';
  }
}

function refresh() {
  saveState();
  renderSummary();
}

function escapeAttr(text) {
  return String(text).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
}

function init() {
  const incomeInput = document.getElementById('income');
  const otherInput = document.getElementById('other-income');
  incomeInput.value = formatNumber(state.income);
  otherInput.value = formatNumber(state.otherIncome);

  incomeInput.addEventListener('input', () => {
    state.income = parseAmount(incomeInput.value);
    refresh();
  });
  otherInput.addEventListener('input', () => {
    state.otherIncome = parseAmount(otherInput.value);
    refresh();
  });
  incomeInput.addEventListener('blur', () => { incomeInput.value = formatNumber(state.income); });
  otherInput.addEventListener('blur', () => { otherInput.value = formatNumber(state.otherIncome); });

  const tbody = document.getElementById('expense-rows');
  tbody.addEventListener('input', (event) => {
    const target = event.target;
    const index = Number(target.dataset.index);
    const field = target.dataset.field;
    if (!Number.isInteger(index) || !state.rows[index]) return;
    if (field === 'name') state.rows[index].name = target.value;
    if (field === 'amount') state.rows[index].amount = parseAmount(target.value);
    if (field === 'type') state.rows[index].type = target.value;
    refresh();
  });
  tbody.addEventListener('change', (event) => {
    const target = event.target;
    if (target.dataset.field === 'amount') {
      const index = Number(target.dataset.index);
      target.value = formatNumber(state.rows[index].amount);
    }
  });
  tbody.addEventListener('click', (event) => {
    const button = event.target.closest('[data-remove]');
    if (!button) return;
    state.rows.splice(Number(button.dataset.remove), 1);
    renderRows();
    refresh();
  });

  document.getElementById('add-row').addEventListener('click', () => {
    state.rows.push({ name: 'Kategori baru', amount: 0, type: 'want' });
    renderRows();
    refresh();
    const inputs = tbody.querySelectorAll('.name-input');
    inputs[inputs.length - 1]?.focus();
    inputs[inputs.length - 1]?.select();
  });

  document.querySelectorAll('[data-preset]').forEach((button) => {
    button.addEventListener('click', () => {
      const preset = PRESETS[button.dataset.preset];
      if (!preset) return;
      state = structuredClone({ income: preset.income, otherIncome: preset.otherIncome, rows: preset.rows });
      incomeInput.value = formatNumber(state.income);
      otherInput.value = formatNumber(state.otherIncome);
      renderRows();
      refresh();
    });
  });

  document.getElementById('reset-budget').addEventListener('click', () => {
    state = structuredClone(DEFAULT_STATE);
    incomeInput.value = formatNumber(state.income);
    otherInput.value = formatNumber(state.otherIncome);
    renderRows();
    refresh();
  });

  renderRows();
  refresh();
}

init();
