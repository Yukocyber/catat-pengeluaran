// Lightweight SVG Donut Chart & Category Breakdown

import { getCategoryMeta, formatRupiah } from './parser.js';

export function renderCategoryDonut(container, legendContainer, transactions) {
  const expenses = transactions.filter((t) => t.type === 'expense');
  const total = expenses.reduce((sum, t) => sum + t.amount, 0);

  if (total === 0) {
    container.innerHTML = `
      <div class="chart-empty">
        <div class="chart-empty-ring"></div>
        <span>Belum ada pengeluaran</span>
      </div>
    `;
    legendContainer.innerHTML = `<p class="muted-note">Catat pengeluaran lewat voice note atau chat untuk melihat grafik kategori.</p>`;
    return;
  }

  const byCategory = new Map();
  for (const tx of expenses) {
    byCategory.set(tx.category, (byCategory.get(tx.category) || 0) + tx.amount);
  }

  const slices = Array.from(byCategory.entries())
    .map(([catId, amount]) => ({
      catId,
      amount,
      pct: (amount / total) * 100,
      meta: getCategoryMeta('expense', catId)
    }))
    .sort((a, b) => b.amount - a.amount);

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  const circles = slices
    .map((s) => {
      const dash = (s.amount / total) * circumference;
      const gap = slices.length > 1 ? 3 : 0;
      const visibleDash = Math.max(0, dash - gap);
      const circle = `
        <circle
          cx="76" cy="76" r="${radius}"
          fill="transparent"
          stroke="${s.meta.color}"
          stroke-width="18"
          stroke-dasharray="${visibleDash} ${circumference - visibleDash}"
          stroke-dashoffset="${-offset}"
          stroke-linecap="round"
        >
          <title>${s.meta.label}: ${formatRupiah(s.amount)} (${s.pct.toFixed(1)}%)</title>
        </circle>
      `;
      offset += dash;
      return circle;
    })
    .join('');

  container.innerHTML = `
    <div class="donut-wrap">
      <svg viewBox="0 0 152 152" class="donut-svg" aria-label="Grafik Pengeluaran per Kategori">
        <circle cx="76" cy="76" r="${radius}" fill="transparent" stroke="var(--border-subtle)" stroke-width="18"></circle>
        <g transform="rotate(-90 76 76)">${circles}</g>
      </svg>
      <div class="donut-center">
        <span class="donut-label">Total Keluar</span>
        <strong class="donut-value">${formatRupiah(total)}</strong>
      </div>
    </div>
  `;

  legendContainer.innerHTML = slices
    .map(
      (s) => `
      <div class="legend-item">
        <div class="legend-left">
          <span class="legend-dot" style="background:${s.meta.color}"></span>
          <span class="legend-icon">${s.meta.icon}</span>
          <span class="legend-name">${s.meta.label}</span>
        </div>
        <div class="legend-right">
          <span class="legend-amount">${formatRupiah(s.amount)}</span>
          <span class="legend-pct">${s.pct.toFixed(0)}%</span>
        </div>
      </div>
    `
    )
    .join('');
}

/**
 * Render 7-day Income vs Expense bar chart
 */
export function renderWeeklyTrend(container, transactions) {
  const days = [];
  const now = new Date();
  const dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const key = d.toDateString();
    days.push({
      key,
      label: i === 0 ? 'Hari ini' : dayNames[d.getDay()],
      income: 0,
      expense: 0
    });
  }

  const dayMap = new Map(days.map((d) => [d.key, d]));
  for (const tx of transactions) {
    const key = new Date(tx.date).toDateString();
    const bucket = dayMap.get(key);
    if (!bucket) continue;
    if (tx.type === 'income') bucket.income += tx.amount;
    else bucket.expense += tx.amount;
  }

  const maxVal = Math.max(100000, ...days.map((d) => Math.max(d.income, d.expense)));

  container.innerHTML = `
    <div class="trend-bars">
      ${days
        .map((d) => {
          const incH = d.income > 0 ? Math.max(6, Math.round((d.income / maxVal) * 100)) : 0;
          const expH = d.expense > 0 ? Math.max(6, Math.round((d.expense / maxVal) * 100)) : 0;
          const tooltip = `${d.label} — Masuk: ${formatRupiah(d.income)} | Keluar: ${formatRupiah(d.expense)}`;
          return `
            <div class="trend-col" title="${tooltip}">
              <div class="trend-pair">
                <div class="trend-bar income" style="height:${incH}%"></div>
                <div class="trend-bar expense" style="height:${expH}%"></div>
              </div>
              <span class="trend-label">${d.label}</span>
            </div>
          `;
        })
        .join('')}
    </div>
    <div class="trend-legend">
      <span><i class="dot-inc"></i> Pemasukan</span>
      <span><i class="dot-exp"></i> Pengeluaran</span>
    </div>
  `;
}
