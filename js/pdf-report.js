// Print-ready PDF Financial Statement Generator (works offline without popups via hidden iframe)

import { formatRupiah, getCategoryMeta } from './parser.js';
import { computeWalletBalances } from './storage.js';

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const PERIOD_LABELS = {
  today: 'Hari Ini',
  week: '7 Hari Terakhir',
  month: 'Bulan Ini',
  all: 'Semua Periode'
};

export function exportReportToPDF({ transactions, allTransactions, period, monthlyBudget }) {
  const income = transactions.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expense = transactions.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const balance = income - expense;
  const wallets = computeWalletBalances(allTransactions);

  // Category breakdown
  const catMap = new Map();
  for (const tx of transactions) {
    if (tx.type !== 'expense') continue;
    catMap.set(tx.category, (catMap.get(tx.category) || 0) + tx.amount);
  }
  const catRows = Array.from(catMap.entries())
    .map(([id, amt]) => ({
      meta: getCategoryMeta('expense', id),
      amount: amt,
      pct: expense > 0 ? Math.round((amt / expense) * 100) : 0
    }))
    .sort((a, b) => b.amount - a.amount);

  const sortedTx = [...transactions].sort((a, b) => new Date(b.date) - new Date(a.date));

  const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>Laporan Keuangan Catat Pengeluaran</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      color: #0f172a;
      background: #fff;
      padding: 28px 32px;
      font-size: 12px;
      line-height: 1.45;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      border-bottom: 2px solid #7c3aed;
      padding-bottom: 14px;
      margin-bottom: 20px;
    }
    .brand { font-size: 20px; font-weight: 800; color: #6d28d9; }
    .sub { color: #64748b; font-size: 11px; margin-top: 2px; }
    .meta { text-align: right; color: #475569; font-size: 11px; }
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 12px;
      margin-bottom: 20px;
    }
    .kpi {
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 12px 14px;
      background: #f8fafc;
    }
    .kpi-label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.04em; color: #64748b; font-weight: 700; }
    .kpi-val { font-size: 17px; font-weight: 800; margin-top: 4px; font-family: ui-monospace, monospace; }
    .inc { color: #059669; }
    .exp { color: #dc2626; }
    .trf { color: #4f46e5; }
    h2 {
      font-size: 13px;
      font-weight: 800;
      margin: 18px 0 8px;
      color: #0f172a;
      border-left: 3px solid #7c3aed;
      padding-left: 8px;
    }
    .two-col {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      margin-bottom: 16px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 6px;
    }
    th, td {
      padding: 7px 8px;
      border-bottom: 1px solid #e2e8f0;
      text-align: left;
    }
    th {
      background: #f1f5f9;
      font-size: 10px;
      text-transform: uppercase;
      color: #475569;
      font-weight: 700;
    }
    .right { text-align: right; font-family: ui-monospace, monospace; font-weight: 600; }
    .footer {
      margin-top: 24px;
      padding-top: 10px;
      border-top: 1px solid #e2e8f0;
      display: flex;
      justify-content: space-between;
      color: #94a3b8;
      font-size: 10px;
    }
    @media print {
      body { padding: 0; }
      @page { margin: 14mm; }
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">Catat Pengeluaran — Laporan Keuangan</div>
      <div class="sub">Periode: ${PERIOD_LABELS[period] || 'Semua'} • Target Budget Bulanan: ${formatRupiah(monthlyBudget)}</div>
    </div>
    <div class="meta">
      <div>Dicetak: ${new Date().toLocaleString('id-ID')}</div>
      <div>Total Transaksi: ${transactions.length}</div>
    </div>
  </div>

  <div class="kpi-grid">
    <div class="kpi">
      <div class="kpi-label">Saldo Bersih</div>
      <div class="kpi-val">${formatRupiah(balance)}</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">Total Pemasukan</div>
      <div class="kpi-val inc">${formatRupiah(income)}</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">Total Pengeluaran</div>
      <div class="kpi-val exp">${formatRupiah(expense)}</div>
    </div>
  </div>

  <div class="two-col">
    <div>
      <h2>Saldo per Dompet &amp; Rekening</h2>
      <table>
        <thead><tr><th>Dompet</th><th class="right">Transaksi</th><th class="right">Saldo</th></tr></thead>
        <tbody>
          ${wallets
            .map(
              (w) => `<tr><td>${escapeHtml(w.name)}</td><td class="right">${w.count}x</td><td class="right ${w.balance >= 0 ? 'inc' : 'exp'}">${formatRupiah(w.balance)}</td></tr>`
            )
            .join('')}
        </tbody>
      </table>
    </div>
    <div>
      <h2>Pengeluaran per Kategori</h2>
      <table>
        <thead><tr><th>Kategori</th><th class="right">Porsi</th><th class="right">Total</th></tr></thead>
        <tbody>
          ${
            catRows.length
              ? catRows
                  .map(
                    (c) => `<tr><td>${c.meta.icon} ${escapeHtml(c.meta.label)}</td><td class="right">${c.pct}%</td><td class="right exp">${formatRupiah(c.amount)}</td></tr>`
                  )
                  .join('')
              : '<tr><td colspan="3" style="color:#64748b">Belum ada pengeluaran pada periode ini.</td></tr>'
          }
        </tbody>
      </table>
    </div>
  </div>

  <h2>Rincian Transaksi</h2>
  <table>
    <thead>
      <tr>
        <th>Tanggal</th>
        <th>Deskripsi</th>
        <th>Kategori</th>
        <th>Dompet</th>
        <th class="right">Nominal</th>
      </tr>
    </thead>
    <tbody>
      ${sortedTx
        .map((tx) => {
          const cat = getCategoryMeta(tx.type, tx.category);
          const sign = tx.type === 'income' ? '+' : tx.type === 'transfer' ? '⇄ ' : '-';
          const cls = tx.type === 'income' ? 'inc' : tx.type === 'transfer' ? 'trf' : 'exp';
          return `
            <tr>
              <td>${new Date(tx.date).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
              <td>${escapeHtml(tx.title)}</td>
              <td>${cat.icon} ${escapeHtml(cat.label)}</td>
              <td>${escapeHtml(tx.paymentMethod)}</td>
              <td class="right ${cls}">${sign}${formatRupiah(tx.amount)}</td>
            </tr>
          `;
        })
        .join('')}
    </tbody>
  </table>

  <div class="footer">
    <span>Dibuat otomatis oleh Catat Pengeluaran (Voice &amp; Chat Finance)</span>
    <span>Gunakan "Save as PDF" pada dialog cetak untuk menyimpan file PDF</span>
  </div>
</body>
</html>`;

  // Render inside hidden iframe and invoke print() cleanly
  let iframe = document.getElementById('catatsuara-print-frame');
  if (iframe) iframe.remove();

  iframe = document.createElement('iframe');
  iframe.id = 'catatsuara-print-frame';
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow.document;
  doc.open();
  doc.write(html);
  doc.close();

  setTimeout(() => {
    iframe.contentWindow.focus();
    iframe.contentWindow.print();
  }, 250);
}
