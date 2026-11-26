// savings.js — savings-goal planner on savings.html.
// Given a target, what is already saved, a monthly contribution and an optional
// monthly return, it computes months to goal, the finish date, and a progress bar.

import { formatNumber, formatPercent, formatRupiah, parseAmount } from './format.js';

const STORAGE_KEY = 'anggaranku-savings-v1';

const DEFAULT_GOAL = { name: 'Dana darurat', target: 30000000, saved: 8500000, monthly: 2000000, returnPct: 0.4 };

let goal = loadGoal();

function loadGoal() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Number.isFinite(parsed.target)) return parsed;
    }
  } catch {
    // fall through to defaults
  }
  return { ...DEFAULT_GOAL };
}

function saveGoal() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(goal));
  } catch {
    // ignore
  }
}

// Simulate month by month with a monthly return so the answer matches the projection table.
function simulate(g) {
  const monthlyRate = g.returnPct / 100;
  let balance = g.saved;
  let months = 0;
  const rows = [];
  if (balance >= g.target) return { months: 0, rows, finalBalance: balance };
  while (balance < g.target && months < 600) {
    balance = balance * (1 + monthlyRate) + g.monthly;
    months += 1;
    if (months <= 12 || months % 6 === 0 || balance >= g.target) {
      rows.push({ month: months, balance });
    }
  }
  return { months, rows, finalBalance: balance };
}

function finishDate(months) {
  const date = new Date();
  date.setMonth(date.getMonth() + months);
  return date.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
}

function render() {
  saveGoal();
  const progress = goal.target > 0 ? Math.min(100, (goal.saved / goal.target) * 100) : 0;
  document.getElementById('goal-name-out').textContent = goal.name || 'Target tabungan';
  const progressTrack = document.querySelector('.progress-track');
  progressTrack.setAttribute('aria-valuenow', String(Math.round(progress)));
  progressTrack.setAttribute('aria-valuemin', '0');
  progressTrack.setAttribute('aria-valuemax', '100');
  progressTrack.setAttribute('aria-valuetext', `${formatPercent(progress)} terkumpul`);
  document.getElementById('goal-progress-fill').style.width = `${progress}%`;
  document.getElementById('goal-progress-text').textContent =
    `${formatRupiah(goal.saved)} dari ${formatRupiah(goal.target)} (${formatPercent(progress)} terkumpul)`;

  const result = simulate(goal);
  const summary = document.getElementById('goal-summary');
  if (goal.monthly <= 0 && goal.saved < goal.target) {
    summary.textContent = 'Isi setoran bulanan untuk melihat kapan target tercapai.';
  } else if (result.months === 0) {
    summary.textContent = 'Target sudah tercapai — selamat! Tetapkan target berikutnya.';
  } else {
    const years = Math.floor(result.months / 12);
    const rest = result.months % 12;
    const duration = years > 0 ? `${years} tahun ${rest} bulan` : `${rest} bulan`;
    summary.textContent =
      `Dengan setoran ${formatRupiah(goal.monthly)} per bulan, target tercapai dalam ${duration} ` +
      `(${result.months} bulan) — sekitar ${finishDate(result.months)}.`;
  }

  const tbody = document.getElementById('projection-rows');
  tbody.innerHTML = result.rows
    .map((row) => `<tr><td>Bulan ke-${row.month}</td><td class="num">${formatRupiah(row.balance)}</td></tr>`)
    .join('') || '<tr><td colspan="2">Belum ada proyeksi.</td></tr>';

  // What-if: how much per month to finish in 12 / 24 / 36 months (ignoring return for a clean rule of thumb).
  const remaining = Math.max(0, goal.target - goal.saved);
  document.getElementById('need-12').textContent = formatRupiah(remaining / 12);
  document.getElementById('need-24').textContent = formatRupiah(remaining / 24);
  document.getElementById('need-36').textContent = formatRupiah(remaining / 36);
}

function bindMoney(id, key) {
  const input = document.getElementById(id);
  input.value = formatNumber(goal[key]);
  input.addEventListener('input', () => {
    goal[key] = parseAmount(input.value);
    render();
  });
  input.addEventListener('blur', () => {
    input.value = formatNumber(goal[key]);
  });
}

function init() {
  const nameInput = document.getElementById('goal-name');
  nameInput.value = goal.name;
  nameInput.addEventListener('input', () => {
    goal.name = nameInput.value;
    render();
  });

  bindMoney('goal-target', 'target');
  bindMoney('goal-saved', 'saved');
  bindMoney('goal-monthly', 'monthly');

  const returnInput = document.getElementById('goal-return');
  returnInput.value = String(goal.returnPct).replace('.', ',');
  returnInput.addEventListener('input', () => {
    const n = Number(returnInput.value.replace(',', '.'));
    goal.returnPct = Number.isFinite(n) && n >= 0 ? n : 0;
    render();
  });

  document.querySelectorAll('[data-goal-preset]').forEach((button) => {
    button.addEventListener('click', () => {
      const presets = {
        emergency: { name: 'Dana darurat', target: 30000000, saved: 8500000, monthly: 2000000, returnPct: 0.4 },
        downpayment: { name: 'Uang muka rumah', target: 150000000, saved: 25000000, monthly: 4000000, returnPct: 0.5 },
        education: { name: 'Dana pendidikan anak', target: 100000000, saved: 12000000, monthly: 2500000, returnPct: 0.6 },
        holiday: { name: 'Liburan keluarga', target: 20000000, saved: 3000000, monthly: 1500000, returnPct: 0.3 },
      };
      const preset = presets[button.dataset.goalPreset];
      if (!preset) return;
      goal = { ...preset };
      document.getElementById('goal-name').value = goal.name;
      document.getElementById('goal-target').value = formatNumber(goal.target);
      document.getElementById('goal-saved').value = formatNumber(goal.saved);
      document.getElementById('goal-monthly').value = formatNumber(goal.monthly);
      document.getElementById('goal-return').value = String(goal.returnPct).replace('.', ',');
      render();
    });
  });

  render();
}

init();
