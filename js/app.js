import {
  CATEGORIES,
  PAYMENT_METHODS,
  parseFinancialText,
  getCategoryMeta,
  formatRupiah
} from './parser.js';
import {
  loadState,
  saveState,
  createEmptyState,
  filterTransactionsByPeriod,
  exportTransactionsToCSV,
  computeWalletBalances,
  exportBackupJSON,
  parseBackupJSON
} from './storage.js';
import { VoiceNoteRecorder } from './voice.js';
import { renderCategoryDonut, renderWeeklyTrend } from './charts.js';
import {
  fileToCompressedDataUrl,
  generateSampleReceipt,
  analyzeReceiptWithGemini,
  getSavedGeminiKey,
  saveGeminiKey
} from './receipt.js';
import { exportReportToPDF } from './pdf-report.js';

let state = loadState();
let activePeriod = 'month';
let activeWalletFilter = null;
let pendingReceiptDataUrl = null;
let pendingProfileAvatar = null;
let recInterval = null;
let recSeconds = 0;
let simTimer = null;
let toastTimer = null;

// Simulated Indonesian voice notes for instant testing without mic
const SIMULATED_VOICES = [
  'tadi beli es kopi susu 26rb sama pisang goreng 15rb pake qris',
  'bayar bensin pertamax 100rb terus parkir goceng cash',
  'terima transfer bonus proyek 1,5 juta masuk ke mandiri',
  'makan malam mie ayam bakso 32rb sama es teh 6rb pake gopay',
  'bayar langganan netflix 65rb sama spotify 55rb via bca'
];
let simIndex = 0;

// DOM Refs
const el = {
  chatStream: document.getElementById('chatStream'),
  chatForm: document.getElementById('chatForm'),
  chatInput: document.getElementById('chatInput'),
  btnMic: document.getElementById('btnMic'),
  btnReceipt: document.getElementById('btnReceipt'),
  btnClearChat: document.getElementById('btnClearChat'),
  btnClearHistory: document.getElementById('btnClearHistory'),
  btnSimVoice: document.getElementById('btnSimVoice'),
  quickChips: document.getElementById('quickChips'),
  recordingBar: document.getElementById('recordingBar'),
  recTimer: document.getElementById('recTimer'),
  recWaves: document.getElementById('recWaves'),
  recTranscript: document.getElementById('recTranscript'),
  btnRecCancel: document.getElementById('btnRecCancel'),
  btnRecSend: document.getElementById('btnRecSend'),
  voiceSupportLabel: document.getElementById('voiceSupportLabel'),
  periodPills: document.getElementById('periodPills'),
  kpiBalance: document.getElementById('kpiBalance'),
  kpiIncome: document.getElementById('kpiIncome'),
  kpiExpense: document.getElementById('kpiExpense'),
  kpiTxCount: document.getElementById('kpiTxCount'),
  budgetSubtitle: document.getElementById('budgetSubtitle'),
  budgetFill: document.getElementById('budgetFill'),
  budgetUsed: document.getElementById('budgetUsed'),
  budgetLimit: document.getElementById('budgetLimit'),
  btnEditBudget: document.getElementById('btnEditBudget'),
  donutContainer: document.getElementById('donutContainer'),
  legendContainer: document.getElementById('legendContainer'),
  trendContainer: document.getElementById('trendContainer'),
  insightsStrip: document.getElementById('insightsStrip'),
  walletGrid: document.getElementById('walletGrid'),
  walletFilterHint: document.getElementById('walletFilterHint'),
  btnClearWalletFilter: document.getElementById('btnClearWalletFilter'),
  txList: document.getElementById('txList'),
  searchTx: document.getElementById('searchTx'),
  filterType: document.getElementById('filterType'),
  btnExportPdf: document.getElementById('btnExportPdf'),
  btnExportCsv: document.getElementById('btnExportCsv'),
  btnBackupJson: document.getElementById('btnBackupJson'),
  btnRestoreJson: document.getElementById('btnRestoreJson'),
  restoreFileInput: document.getElementById('restoreFileInput'),
  btnResetDemo: document.getElementById('btnResetDemo'),
  btnTheme: document.getElementById('btnTheme'),
  themeIcon: document.getElementById('themeIcon'),
  editModal: document.getElementById('editModal'),
  editForm: document.getElementById('editForm'),
  editId: document.getElementById('editId'),
  editTitle: document.getElementById('editTitle'),
  editType: document.getElementById('editType'),
  editAmount: document.getElementById('editAmount'),
  editCategory: document.getElementById('editCategory'),
  editPayment: document.getElementById('editPayment'),
  btnCloseModal: document.getElementById('btnCloseModal'),
  btnCancelModal: document.getElementById('btnCancelModal'),
  btnDeleteInModal: document.getElementById('btnDeleteInModal'),
  receiptModal: document.getElementById('receiptModal'),
  btnCloseReceipt: document.getElementById('btnCloseReceipt'),
  btnCancelReceipt: document.getElementById('btnCancelReceipt'),
  btnChooseReceiptFile: document.getElementById('btnChooseReceiptFile'),
  receiptFileInput: document.getElementById('receiptFileInput'),
  btnSampleReceipt: document.getElementById('btnSampleReceipt'),
  receiptPreviewWrap: document.getElementById('receiptPreviewWrap'),
  receiptPreviewImg: document.getElementById('receiptPreviewImg'),
  receiptExtractedText: document.getElementById('receiptExtractedText'),
  geminiApiKeyInput: document.getElementById('geminiApiKeyInput'),
  btnGeminiOcr: document.getElementById('btnGeminiOcr'),
  btnSubmitReceipt: document.getElementById('btnSubmitReceipt'),
  profileGreeting: document.getElementById('profileGreeting'),
  profileAvatarImg: document.getElementById('profileAvatarImg'),
  profileAvatarInitial: document.getElementById('profileAvatarInitial'),
  btnAvatarEdit: document.getElementById('btnAvatarEdit'),
  btnEditProfile: document.getElementById('btnEditProfile'),
  profileModal: document.getElementById('profileModal'),
  btnCloseProfile: document.getElementById('btnCloseProfile'),
  btnCancelProfile: document.getElementById('btnCancelProfile'),
  profileForm: document.getElementById('profileForm'),
  profileNameInput: document.getElementById('profileNameInput'),
  profilePhotoInput: document.getElementById('profilePhotoInput'),
  btnPickProfilePhoto: document.getElementById('btnPickProfilePhoto'),
  btnRemoveProfilePhoto: document.getElementById('btnRemoveProfilePhoto'),
  modalAvatarImg: document.getElementById('modalAvatarImg'),
  modalAvatarInitial: document.getElementById('modalAvatarInitial'),
  toast: document.getElementById('toast'),
  paneChat: document.getElementById('paneChat'),
  paneDashboard: document.getElementById('paneDashboard')
};

// Audio & receipt image cache (in-memory for current session)
const audioUrlMap = new Map();
const receiptImageMap = new Map();

function showToast(message) {
  el.toast.textContent = message;
  el.toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.toast.classList.add('hidden'), 2800);
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  el.themeIcon.textContent = theme === 'dark' ? '☀️' : '🌙';
}

function formatTimeShort(iso) {
  return new Date(iso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
}

function formatDateFriendly(iso) {
  const d = new Date(iso);
  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  const yest = new Date(now);
  yest.setDate(now.getDate() - 1);
  const isYest = d.toDateString() === yest.toDateString();
  const time = formatTimeShort(iso);
  if (isToday) return `Hari ini, ${time}`;
  if (isYest) return `Kemarin, ${time}`;
  return `${d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}, ${time}`;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ==========================================
// RENDER CHAT
// ==========================================
// Render Chat: skip legacy demo/voice user bubbles so VN results stay hidden
function renderChat() {
  const txById = new Map(state.transactions.map((t) => [t.id, t]));
  const visibleMessages = state.messages.filter(
    (m) => !(m.role === 'user' && m.source === 'voice') && m.id !== 'msg_demo_bot'
  );

  if (visibleMessages.length === 0) {
    el.chatStream.innerHTML = `
      <div class="chat-empty-state">
        <div class="chat-empty-icon">💬</div>
        <strong>Mulai Catatan Pertama Kamu</strong>
        <p>Tekan tombol mikrofon 🎙️ untuk bicara, atau ketik langsung transaksi di bawah.</p>
      </div>
    `;
    return;
  }

  el.chatStream.innerHTML = visibleMessages
    .map((m) => {
      const isUser = m.role === 'user';
      let bubbleHtml = '';

      if (isUser && m.source === 'voice') {
        const dur = m.durationSec || 3;
        const durStr = `0:${String(dur).padStart(2, '0')}`;
        const hasAudio = audioUrlMap.has(m.id);
        const bars = [10, 18, 13, 21, 9, 17, 22, 12, 16, 19, 11, 15, 8, 14]
          .map((h) => `<i style="height:${h}px"></i>`)
          .join('');
        bubbleHtml = `
          <div class="bubble vn-bubble">
            <div class="vn-top">
              <button class="vn-play" data-play-id="${m.id}" title="${hasAudio ? 'Putar rekaman' : 'Putar voice note'}" aria-label="Putar voice note">
                <svg class="vn-icon-play" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M8 5.14v13.72a1 1 0 0 0 1.53.85l10.8-6.86a1 1 0 0 0 0-1.7L9.53 4.29A1 1 0 0 0 8 5.14z" />
                </svg>
                <svg class="vn-icon-pause hidden" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <rect x="6" y="5" width="4.5" height="14" rx="1.2" />
                  <rect x="13.5" y="5" width="4.5" height="14" rx="1.2" />
                </svg>
              </button>
              <div class="vn-bars">${bars}</div>
              <span class="vn-dur mono">${durStr}</span>
            </div>
          </div>
        `;
      } else if (isUser && m.source === 'receipt') {
        const imgSrc = receiptImageMap.get(m.id);
        bubbleHtml = `
          <div class="bubble">
            ${imgSrc ? `<img src="${imgSrc}" alt="Foto struk" class="receipt-thumb" />` : '🧾 <strong>Foto Struk</strong><br/>'}
            <span>${escapeHtml(m.text)}</span>
          </div>
        `;
      } else {
        bubbleHtml = `<div class="bubble">${escapeHtml(m.text)}</div>`;
      }

      let txCardsHtml = '';
      if (!isUser && Array.isArray(m.txIds) && m.txIds.length > 0) {
        const cards = m.txIds
          .map((id) => txById.get(id))
          .filter(Boolean)
          .map((tx) => {
            const cat = getCategoryMeta(tx.type, tx.category);
            const sign = tx.type === 'income' ? '+' : tx.type === 'transfer' ? '⇄ ' : '-';
            return `
              <div class="chat-tx-card" data-edit-tx="${tx.id}" title="Klik untuk edit transaksi">
                <div class="chat-tx-left">
                  <div class="tx-icon-badge">${cat.icon}</div>
                  <div class="tx-meta">
                    <div class="tx-title">${escapeHtml(tx.title)}</div>
                    <div class="tx-tags">
                      <span class="tag-pill">${cat.label}</span>
                      <span>${escapeHtml(tx.paymentMethod)}</span>
                    </div>
                  </div>
                </div>
                <div class="chat-tx-right">
                  <div class="tx-amount mono ${tx.type}">${sign}${formatRupiah(tx.amount)}</div>
                  <div class="tx-edit-hint">Klik untuk ubah</div>
                </div>
              </div>
            `;
          })
          .join('');
        if (cards) {
          txCardsHtml = `<div class="bot-tx-list">${cards}</div>`;
        }
      }

      return `
        <div class="msg ${isUser ? 'msg-user' : 'msg-bot'}">
          ${bubbleHtml}
          ${txCardsHtml}
          <span class="msg-time">${formatTimeShort(m.timestamp)}</span>
        </div>
      `;
    })
    .join('');

  el.chatStream.scrollTop = el.chatStream.scrollHeight;
}

// ==========================================
// RENDER DASHBOARD
// ==========================================
function renderDashboard() {
  const periodTx = filterTransactionsByPeriod(state.transactions, activePeriod);
  const income = periodTx.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expense = periodTx.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const balance = income - expense;

  el.kpiBalance.textContent = formatRupiah(balance);
  el.kpiIncome.textContent = formatRupiah(income);
  el.kpiExpense.textContent = formatRupiah(expense);
  el.kpiTxCount.textContent = `${periodTx.length} transaksi`;

  // Monthly budget calculation (always based on current month)
  const monthTx = filterTransactionsByPeriod(state.transactions, 'month');
  const monthExpense = monthTx.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const budget = state.monthlyBudget || 4000000;
  const pct = Math.min(100, Math.round((monthExpense / budget) * 100));

  el.budgetUsed.textContent = formatRupiah(monthExpense);
  el.budgetLimit.textContent = formatRupiah(budget);
  el.budgetFill.style.width = `${pct}%`;
  el.budgetFill.classList.remove('warn', 'danger');
  if (monthExpense >= budget) {
    el.budgetFill.classList.add('danger');
    el.budgetSubtitle.textContent = `Melebihi budget bulanan (${Math.round((monthExpense / budget) * 100)}%)`;
  } else if (pct >= 75) {
    el.budgetFill.classList.add('warn');
    el.budgetSubtitle.textContent = `Hati-hati, sudah terpakai ${pct}% dari target bulanan`;
  } else {
    el.budgetSubtitle.textContent = `Terpakai ${pct}% dari target bulanan (sisa ${formatRupiah(budget - monthExpense)})`;
  }

  // Donut Chart & 7-Day Trend
  renderCategoryDonut(el.donutContainer, el.legendContainer, periodTx);
  renderWeeklyTrend(el.trendContainer, state.transactions);

  // Smart Insights
  renderInsights(monthTx, budget);

  // Multi-Wallet Balances
  renderWallets(state.transactions);

  // History List (with search, wallet & type filter)
  const q = (el.searchTx.value || '').trim().toLowerCase();
  const typeFilter = el.filterType.value;

  const filtered = periodTx
    .filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (activeWalletFilter) {
        const matchesWallet =
          tx.paymentMethod === activeWalletFilter ||
          tx.fromWallet === activeWalletFilter ||
          tx.toWallet === activeWalletFilter;
        if (!matchesWallet) return false;
      }
      if (!q) return true;
      const cat = getCategoryMeta(tx.type, tx.category);
      return (
        tx.title.toLowerCase().includes(q) ||
        cat.label.toLowerCase().includes(q) ||
        tx.paymentMethod.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  if (filtered.length === 0) {
    el.txList.innerHTML = `<div class="empty-state">Belum ada transaksi yang cocok pada periode ini.</div>`;
    return;
  }

  el.txList.innerHTML = filtered
    .map((tx) => {
      const cat = getCategoryMeta(tx.type, tx.category);
      const sign = tx.type === 'income' ? '+' : tx.type === 'transfer' ? '⇄ ' : '-';
      const srcBadge = tx.source === 'voice' ? '🎙️' : tx.source === 'receipt' ? '📷' : '💬';
      return `
        <div class="tx-row" data-edit-tx="${tx.id}">
          <div class="tx-row-left">
            <div class="tx-icon-badge">${cat.icon}</div>
            <div class="tx-meta">
              <div class="tx-title">${escapeHtml(tx.title)}</div>
              <div class="tx-tags">
                <span class="tag-pill">${cat.label}</span>
                <span>${escapeHtml(tx.paymentMethod)}</span>
                <span title="${tx.source === 'voice' ? 'Dicatat via Voice Note' : 'Dicatat via Chat'}">${srcBadge}</span>
              </div>
            </div>
          </div>
          <div class="tx-row-right">
            <div class="tx-amount mono ${tx.type}">${sign}${formatRupiah(tx.amount)}</div>
            <div class="tx-date">${formatDateFriendly(tx.date)}</div>
          </div>
        </div>
      `;
    })
    .join('');
}

function renderInsights(monthTx, budget) {
  const expenses = monthTx.filter((t) => t.type === 'expense');
  const totalExp = expenses.reduce((s, t) => s + t.amount, 0);
  const now = new Date();
  const dayOfMonth = Math.max(1, now.getDate());
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const dailyAvg = Math.round(totalExp / dayOfMonth);
  const projected = dailyAvg * daysInMonth;

  const catTotals = new Map();
  for (const tx of expenses) {
    catTotals.set(tx.category, (catTotals.get(tx.category) || 0) + tx.amount);
  }

  if (expenses.length === 0) {
    el.insightsStrip.innerHTML = `<span class="insight-dot">✨</span><span>Belum ada pengeluaran bulan ini. Mulai catat lewat suara, chat, atau tombol aksi cepat di atas.</span>`;
    return;
  }

  const [topId, topVal] = Array.from(catTotals.entries()).sort((a, b) => b[1] - a[1])[0];
  const meta = getCategoryMeta('expense', topId);
  const statusText = projected > budget
    ? 'Perlu sedikit rem supaya tetap di bawah batas bulanan.'
    : 'Masih aman di bawah batas bulanan.';

  el.insightsStrip.innerHTML = `
    <span class="insight-dot">${meta.icon}</span>
    <span>Paling besar di <strong>${escapeHtml(meta.label)}</strong> (${formatRupiah(topVal)}) • Rata-rata <strong class="mono">${formatRupiah(dailyAvg)}/hari</strong> • ${statusText}</span>
  `;
}

function renderWallets(allTransactions) {
  const wallets = computeWalletBalances(allTransactions);
  el.btnClearWalletFilter.classList.toggle('hidden', !activeWalletFilter);
  el.walletFilterHint.textContent = activeWalletFilter
    ? `Menampilkan transaksi dari dompet: ${activeWalletFilter}`
    : 'Klik dompet untuk memfilter riwayat transaksi';

  if (wallets.length === 0) {
    el.walletGrid.innerHTML = `<p class="muted-note">Belum ada aktivitas dompet.</p>`;
    return;
  }

  el.walletGrid.innerHTML = wallets
    .map((w) => {
      const cls = w.balance >= 0 ? 'pos' : 'neg';
      const activeCls = activeWalletFilter === w.name ? 'active' : '';
      return `
        <button class="wallet-chip ${activeCls}" data-wallet="${escapeHtml(w.name)}">
          <div class="wallet-name">
            <span>${escapeHtml(w.name)}</span>
            <span>${w.count}x</span>
          </div>
          <div class="wallet-bal mono ${cls}">${formatRupiah(w.balance)}</div>
        </button>
      `;
    })
    .join('');
}

function getProfileInitial(name) {
  const clean = (name || 'Ilham').trim();
  return (clean.charAt(0) || 'I').toUpperCase();
}

function renderProfile() {
  const profile = state.profile || { name: 'Ilham', avatar: null };
  const name = (profile.name || 'Ilham').trim() || 'Ilham';
  el.profileGreeting.textContent = `Hi, ${name}`;

  if (profile.avatar) {
    el.profileAvatarImg.src = profile.avatar;
    el.profileAvatarImg.classList.remove('hidden');
    el.profileAvatarInitial.classList.add('hidden');
  } else {
    el.profileAvatarImg.src = '';
    el.profileAvatarImg.classList.add('hidden');
    el.profileAvatarInitial.textContent = getProfileInitial(name);
    el.profileAvatarInitial.classList.remove('hidden');
  }
}

function renderAll() {
  renderProfile();
  renderChat();
  renderDashboard();
}

// ==========================================
// HANDLE USER INPUT (CHAT OR VOICE NOTE)
// ==========================================
function processUserInput(text, { source = 'chat', durationSec = 0, audioUrl = null, receiptDataUrl = null } = {}) {
  const clean = (text || '').trim();
  if (!clean) return;

  const userMsgId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  if (audioUrl) {
    audioUrlMap.set(userMsgId, audioUrl);
  }
  if (receiptDataUrl) {
    receiptImageMap.set(userMsgId, receiptDataUrl);
  }

  if (source !== 'voice') {
    state.messages.push({
      id: userMsgId,
      role: 'user',
      source,
      durationSec,
      text: clean,
      timestamp: new Date().toISOString()
    });
  }

  const result = parseFinancialText(clean, { source });

  if (result.command) {
    handleCommand(result.command);
  } else if (result.transactions.length > 0) {
    for (const tx of result.transactions) {
      state.transactions.unshift(tx);
    }

    const totalAmt = result.transactions.reduce((s, t) => s + t.amount, 0);
    const count = result.transactions.length;
    const first = result.transactions[0];
    let replyText = '';
    if (count === 1 && first.type === 'transfer') {
      replyText = `🔄 Transfer tercatat! ${formatRupiah(first.amount)} dipindahkan dari ${first.fromWallet} ke ${first.toWallet} (saldo dompet otomatis diperbarui).`;
    } else if (count === 1) {
      replyText = `Siap! Tercatat 1 ${first.type === 'income' ? 'pemasukan' : 'pengeluaran'} sebesar ${formatRupiah(totalAmt)}.`;
    } else {
      replyText = `Mantap! Langsung terpecah dan tercatat ${count} transaksi (total ${formatRupiah(totalAmt)}).`;
    }

    state.messages.push({
      id: `bot_${Date.now()}`,
      role: 'bot',
      text: replyText,
      txIds: result.transactions.map((t) => t.id),
      timestamp: new Date().toISOString()
    });
    showToast(`✓ ${count} transaksi berhasil dicatat`);
  } else {
    state.messages.push({
      id: `bot_${Date.now()}`,
      role: 'bot',
      text: 'Hmm, saya belum menemukan nominal uang di pesan itu. Coba sertakan angkanya ya, misalnya:\n• "beli makan siang 35rb qris"\n• "gajian 7,5jt ke bca"\n• "parkir goceng cash"',
      timestamp: new Date().toISOString()
    });
  }

  saveState(state);
  renderAll();
}

function handleCommand(command) {
  const now = new Date().toISOString();

  if (command.type === 'undo') {
    if (state.transactions.length === 0) {
      state.messages.push({ id: `bot_${Date.now()}`, role: 'bot', text: 'Belum ada transaksi yang bisa dihapus.', timestamp: now });
      return;
    }
    const removed = state.transactions.shift();
    state.messages.push({
      id: `bot_${Date.now()}`,
      role: 'bot',
      text: `Transaksi terakhir "${removed.title}" (${formatRupiah(removed.amount)}) sudah dihapus.`,
      timestamp: now
    });
    showToast('Transaksi terakhir dihapus');
    return;
  }

  if (command.type === 'set_budget') {
    state.monthlyBudget = command.amount;
    state.messages.push({
      id: `bot_${Date.now()}`,
      role: 'bot',
      text: `🎯 Siap! Target budget bulanan berhasil diubah menjadi ${formatRupiah(command.amount)}.`,
      timestamp: now
    });
    showToast(`Budget diatur ke ${formatRupiah(command.amount)}`);
    return;
  }

  if (command.type === 'wallets') {
    const wallets = computeWalletBalances(state.transactions);
    const lines = wallets.map((w) => `• ${w.name}: ${formatRupiah(w.balance)} (${w.count} transaksi)`).join('\n');
    state.messages.push({
      id: `bot_${Date.now()}`,
      role: 'bot',
      text: wallets.length
        ? `💳 Saldo per Dompet & Rekening:\n${lines}`
        : 'Belum ada transaksi di dompet mana pun.',
      timestamp: now
    });
    return;
  }

  if (command.type === 'category_query') {
    const monthTx = filterTransactionsByPeriod(state.transactions, 'month').filter(
      (t) => t.type === 'expense' && t.category === command.categoryId
    );
    const total = monthTx.reduce((s, t) => s + t.amount, 0);
    const meta = getCategoryMeta('expense', command.categoryId);
    state.messages.push({
      id: `bot_${Date.now()}`,
      role: 'bot',
      text: `${meta.icon} Pengeluaran kategori ${meta.label} bulan ini:\nTotal ${formatRupiah(total)} dari ${monthTx.length} transaksi.`,
      txIds: monthTx.slice(0, 5).map((t) => t.id),
      timestamp: now
    });
    return;
  }

  if (command.type === 'balance') {
    const inc = state.transactions.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const exp = state.transactions.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    state.messages.push({
      id: `bot_${Date.now()}`,
      role: 'bot',
      text: `💰 Ringkasan Saldo Keseluruhan:\n• Total Pemasukan: ${formatRupiah(inc)}\n• Total Pengeluaran: ${formatRupiah(exp)}\n• Saldo Bersih: ${formatRupiah(inc - exp)}`,
      timestamp: now
    });
    return;
  }

  if (command.type === 'summary') {
    const todayTx = filterTransactionsByPeriod(state.transactions, 'today');
    const exp = todayTx.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const inc = todayTx.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    state.messages.push({
      id: `bot_${Date.now()}`,
      role: 'bot',
      text: `📅 Rekap Hari Ini (${todayTx.length} transaksi):\n• Pemasukan: ${formatRupiah(inc)}\n• Pengeluaran: ${formatRupiah(exp)}`,
      txIds: todayTx.slice(0, 5).map((t) => t.id),
      timestamp: now
    });
    return;
  }

  state.messages.push({
    id: `bot_${Date.now()}`,
    role: 'bot',
    text: 'Cara pakai Catat Pengeluaran:\n1. Tekan tombol mikrofon 🎙️ atau ketik santai di chat.\n2. Bisa gabung beberapa item sekaligus: "beli kopi 28rb sama roti 15k pake qris".\n3. Ketik "cek saldo", "ringkasan hari ini", atau "hapus terakhir" kapan saja.',
    timestamp: now
  });
}

// ==========================================
// VOICE NOTE RECORDING & SIMULATION
// ==========================================
function setWaveLevel(level) {
  const bars = el.recWaves.querySelectorAll('span');
  bars.forEach((bar, i) => {
    const wave = Math.sin(Date.now() / 120 + i * 0.7) * 0.5 + 0.5;
    const h = Math.max(5, Math.min(24, Math.round(6 + level * 22 * (0.4 + wave * 0.9))));
    bar.style.height = `${h}px`;
  });
}

const recorder = new VoiceNoteRecorder({
  onStart() {
    recSeconds = 0;
    el.recTimer.textContent = '00:00';
    el.recordingBar.classList.remove('hidden');
    el.btnMic.classList.add('recording');
    clearInterval(recInterval);
    recInterval = setInterval(() => {
      recSeconds += 1;
      const m = String(Math.floor(recSeconds / 60)).padStart(2, '0');
      const s = String(recSeconds % 60).padStart(2, '0');
      el.recTimer.textContent = `${m}:${s}`;
    }, 1000);
  },
  onTranscript() {},
  onLevel(level) {
    setWaveLevel(Math.max(0.15, level));
  },
  onStop({ transcript, durationSec, audioUrl, cancelled }) {
    clearInterval(recInterval);
    el.recordingBar.classList.add('hidden');
    el.btnMic.classList.remove('recording');
    if (cancelled) return;
    if (!transcript) {
      showToast('Suara tidak terdengar jelas, coba ulangi atau ketik di chat');
      return;
    }
    processUserInput(transcript, { source: 'voice', durationSec, audioUrl });
  },
  onError(msg) {
    showToast(msg);
  }
});

function runSimulatedVoiceNote() {
  if (recorder.isRecording || simTimer) return;
  const sample = SIMULATED_VOICES[simIndex % SIMULATED_VOICES.length];
  simIndex += 1;

  const words = sample.split(' ');
  let idx = 0;
  recSeconds = 0;
  el.recTimer.textContent = '00:00';
  el.recTranscript.textContent = 'Menyimulasikan voice note...';
  el.recordingBar.classList.remove('hidden');
  el.btnMic.classList.add('recording');

  simTimer = setInterval(() => {
    idx += 1;
    recSeconds = Math.max(1, Math.ceil(idx / 3));
    el.recTimer.textContent = `00:${String(recSeconds).padStart(2, '0')}`;
    el.recTranscript.textContent = `"${words.slice(0, idx).join(' ')}"`;
    setWaveLevel(0.45 + Math.random() * 0.5);

    if (idx >= words.length) {
      clearInterval(simTimer);
      simTimer = null;
      setTimeout(() => {
        el.recordingBar.classList.add('hidden');
        el.btnMic.classList.remove('recording');
        processUserInput(sample, { source: 'voice', durationSec: Math.max(3, recSeconds) });
      }, 350);
    }
  }, 190);
}

// ==========================================
// EDIT TRANSACTION MODAL
// ==========================================
function populateCategorySelect(type, selectedId) {
  const list = CATEGORIES[type] || CATEGORIES.expense;
  el.editCategory.innerHTML = list
    .map((c) => `<option value="${c.id}" ${c.id === selectedId ? 'selected' : ''}>${c.icon} ${c.label}</option>`)
    .join('');
}

function populatePaymentSelect(selected) {
  el.editPayment.innerHTML = PAYMENT_METHODS.map(
    (pm) => `<option value="${pm.id}" ${pm.id === selected ? 'selected' : ''}>${pm.id}</option>`
  ).join('');
}

function openEditModal(txId) {
  const tx = state.transactions.find((t) => t.id === txId);
  if (!tx) return;
  el.editId.value = tx.id;
  el.editTitle.value = tx.title;
  el.editType.value = tx.type;
  el.editAmount.value = tx.amount;
  populateCategorySelect(tx.type, tx.category);
  populatePaymentSelect(tx.paymentMethod);
  el.editModal.classList.remove('hidden');
}

function closeEditModal() {
  el.editModal.classList.add('hidden');
}

// ==========================================
// EVENT LISTENERS
// ==========================================
el.chatForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const val = el.chatInput.value;
  if (!val.trim()) return;
  el.chatInput.value = '';
  processUserInput(val, { source: 'chat' });
});

el.btnMic.addEventListener('click', () => {
  if (recorder.isRecording) {
    recorder.stop();
  } else {
    recorder.start();
  }
});

el.btnRecSend.addEventListener('click', () => {
  if (recorder.isRecording) recorder.stop();
});

el.btnRecCancel.addEventListener('click', () => {
  if (simTimer) {
    clearInterval(simTimer);
    simTimer = null;
    el.recordingBar.classList.add('hidden');
    el.btnMic.classList.remove('recording');
    return;
  }
  recorder.cancel();
});

if (el.btnSimVoice) {
  el.btnSimVoice.addEventListener('click', runSimulatedVoiceNote);
}

if (el.quickChips) {
  el.quickChips.addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    processUserInput(chip.dataset.text, { source: 'chat' });
  });
}

el.chatStream.addEventListener('click', (e) => {
  const playBtn = e.target.closest('[data-play-id]');
  if (playBtn) {
    const url = audioUrlMap.get(playBtn.dataset.playId);
    const playIcon = playBtn.querySelector('.vn-icon-play');
    const pauseIcon = playBtn.querySelector('.vn-icon-pause');
    if (url) {
      const audio = new Audio(url);
      if (playIcon && pauseIcon) {
        playIcon.classList.add('hidden');
        pauseIcon.classList.remove('hidden');
        audio.onended = () => {
          pauseIcon.classList.add('hidden');
          playIcon.classList.remove('hidden');
        };
      }
      audio.play().catch(() => {
        if (playIcon && pauseIcon) {
          pauseIcon.classList.add('hidden');
          playIcon.classList.remove('hidden');
        }
      });
    } else {
      showToast('Voice note contoh (tidak memiliki file audio)');
    }
    return;
  }

  const card = e.target.closest('[data-edit-tx]');
  if (card) openEditModal(card.dataset.editTx);
});

el.txList.addEventListener('click', (e) => {
  const row = e.target.closest('[data-edit-tx]');
  if (row) openEditModal(row.dataset.editTx);
});

el.periodPills.addEventListener('click', (e) => {
  const pill = e.target.closest('.pill');
  if (!pill) return;
  activePeriod = pill.dataset.period;
  el.periodPills.querySelectorAll('.pill').forEach((p) => p.classList.toggle('active', p === pill));
  renderDashboard();
});

el.searchTx.addEventListener('input', renderDashboard);
el.filterType.addEventListener('change', renderDashboard);

el.btnEditBudget.addEventListener('click', () => {
  const current = state.monthlyBudget || 4000000;
  const input = prompt('Masukkan target batas pengeluaran bulanan (contoh: 5000000):', String(current));
  if (!input) return;
  const parsed = Number(input.replace(/[^\d]/g, ''));
  if (parsed > 0) {
    state.monthlyBudget = parsed;
    saveState(state);
    renderDashboard();
    showToast(`Budget bulanan diatur ke ${formatRupiah(parsed)}`);
  }
});

el.editType.addEventListener('change', () => {
  populateCategorySelect(el.editType.value, null);
});

el.editForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const tx = state.transactions.find((t) => t.id === el.editId.value);
  if (!tx) return;
  tx.title = el.editTitle.value.trim() || tx.title;
  tx.type = el.editType.value;
  tx.amount = Math.max(1, Math.round(Number(el.editAmount.value) || tx.amount));
  tx.category = el.editCategory.value;
  tx.paymentMethod = el.editPayment.value;
  saveState(state);
  closeEditModal();
  renderAll();
  showToast('Transaksi diperbarui');
});

el.btnDeleteInModal.addEventListener('click', () => {
  const id = el.editId.value;
  state.transactions = state.transactions.filter((t) => t.id !== id);
  saveState(state);
  closeEditModal();
  renderAll();
  showToast('Transaksi dihapus');
});

el.btnCloseModal.addEventListener('click', closeEditModal);
el.btnCancelModal.addEventListener('click', closeEditModal);
el.editModal.addEventListener('click', (e) => {
  if (e.target === el.editModal) closeEditModal();
});

el.walletGrid.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-wallet]');
  if (!btn) return;
  const name = btn.dataset.wallet;
  activeWalletFilter = activeWalletFilter === name ? null : name;
  renderDashboard();
});

el.btnClearWalletFilter.addEventListener('click', () => {
  activeWalletFilter = null;
  renderDashboard();
});

el.btnBackupJson.addEventListener('click', () => {
  exportBackupJSON(state);
  showToast('Backup JSON berhasil diunduh');
});

el.btnRestoreJson.addEventListener('click', () => {
  el.restoreFileInput.click();
});

el.restoreFileInput.addEventListener('change', (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      state = parseBackupJSON(String(reader.result || ''));
      activeWalletFilter = null;
      saveState(state);
      applyTheme(state.theme);
      renderAll();
      showToast('Data berhasil dipulihkan dari backup JSON');
    } catch (err) {
      showToast(err.message || 'Gagal membaca file backup');
    }
  };
  reader.readAsText(file);
  el.restoreFileInput.value = '';
});

el.btnExportPdf.addEventListener('click', () => {
  const periodTx = filterTransactionsByPeriod(state.transactions, activePeriod);
  exportReportToPDF({
    transactions: periodTx,
    allTransactions: state.transactions,
    period: activePeriod,
    monthlyBudget: state.monthlyBudget || 4000000
  });
  showToast('Menyiapkan laporan PDF siap cetak...');
});

// ==========================================
// SCAN RECEIPT MODAL HANDLERS
// ==========================================
function openReceiptModal() {
  pendingReceiptDataUrl = null;
  el.receiptPreviewWrap.classList.add('hidden');
  el.receiptExtractedText.value = '';
  el.geminiApiKeyInput.value = getSavedGeminiKey();
  el.receiptModal.classList.remove('hidden');
}

function closeReceiptModal() {
  el.receiptModal.classList.add('hidden');
}

el.btnReceipt.addEventListener('click', openReceiptModal);
el.btnCloseReceipt.addEventListener('click', closeReceiptModal);
el.btnCancelReceipt.addEventListener('click', closeReceiptModal);
el.receiptModal.addEventListener('click', (e) => {
  if (e.target === el.receiptModal) closeReceiptModal();
});

el.btnChooseReceiptFile.addEventListener('click', () => {
  el.receiptFileInput.click();
});

el.receiptFileInput.addEventListener('change', async (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  try {
    pendingReceiptDataUrl = await fileToCompressedDataUrl(file);
    el.receiptPreviewImg.src = pendingReceiptDataUrl;
    el.receiptPreviewWrap.classList.remove('hidden');
    showToast('Foto struk dimuat! Lengkapi teks atau klik Scan dengan AI');

    // Auto-run Gemini OCR if key is already saved
    const savedKey = el.geminiApiKeyInput.value.trim() || getSavedGeminiKey();
    if (savedKey) {
      el.btnGeminiOcr.click();
    }
  } catch (err) {
    showToast(err.message || 'Gagal memuat gambar struk');
  }
  el.receiptFileInput.value = '';
});

el.btnSampleReceipt.addEventListener('click', () => {
  const sample = generateSampleReceipt();
  pendingReceiptDataUrl = sample.dataUrl;
  el.receiptPreviewImg.src = sample.dataUrl;
  el.receiptPreviewWrap.classList.remove('hidden');
  el.receiptExtractedText.value = sample.extractedText;
  showToast(`Struk contoh "${sample.merchant}" berhasil dibaca!`);
});

el.btnGeminiOcr.addEventListener('click', async () => {
  const key = el.geminiApiKeyInput.value.trim();
  if (!key) {
    showToast('Masukkan Gemini API Key terlebih dahulu');
    return;
  }
  if (!pendingReceiptDataUrl) {
    showToast('Pilih foto struk terlebih dahulu');
    return;
  }
  saveGeminiKey(key);
  el.btnGeminiOcr.disabled = true;
  el.btnGeminiOcr.textContent = '⏳ Membaca struk...';
  try {
    const extracted = await analyzeReceiptWithGemini(pendingReceiptDataUrl, key);
    el.receiptExtractedText.value = extracted;
    showToast('✨ Struk berhasil dibaca oleh Gemini AI!');
  } catch (err) {
    showToast(err.message || 'Gagal memanggil Gemini Vision API');
  } finally {
    el.btnGeminiOcr.disabled = false;
    el.btnGeminiOcr.textContent = '🔍 Scan dengan AI';
  }
});

el.btnSubmitReceipt.addEventListener('click', () => {
  const text = el.receiptExtractedText.value.trim();
  if (!text) {
    showToast('Isi hasil baca struk terlebih dahulu (atau klik Coba Contoh Struk)');
    return;
  }
  const imgData = pendingReceiptDataUrl;
  closeReceiptModal();
  processUserInput(text, { source: 'receipt', receiptDataUrl: imgData });
});

// ==========================================
// PROFILE EDIT MODAL HANDLERS
// ==========================================
function syncModalAvatarPreview(avatarDataUrl, name) {
  if (avatarDataUrl) {
    el.modalAvatarImg.src = avatarDataUrl;
    el.modalAvatarImg.classList.remove('hidden');
    el.modalAvatarInitial.classList.add('hidden');
    el.btnRemoveProfilePhoto.classList.remove('hidden');
  } else {
    el.modalAvatarImg.src = '';
    el.modalAvatarImg.classList.add('hidden');
    el.modalAvatarInitial.textContent = getProfileInitial(name);
    el.modalAvatarInitial.classList.remove('hidden');
    el.btnRemoveProfilePhoto.classList.add('hidden');
  }
}

function openProfileModal() {
  const profile = state.profile || { name: 'Ilham', avatar: null };
  pendingProfileAvatar = profile.avatar || null;
  el.profileNameInput.value = profile.name || 'Ilham';
  syncModalAvatarPreview(pendingProfileAvatar, el.profileNameInput.value);
  el.profileModal.classList.remove('hidden');
}

function closeProfileModal() {
  el.profileModal.classList.add('hidden');
}

el.btnAvatarEdit.addEventListener('click', openProfileModal);
el.btnEditProfile.addEventListener('click', openProfileModal);
el.btnCloseProfile.addEventListener('click', closeProfileModal);
el.btnCancelProfile.addEventListener('click', closeProfileModal);
el.profileModal.addEventListener('click', (e) => {
  if (e.target === el.profileModal) closeProfileModal();
});

el.profileNameInput.addEventListener('input', () => {
  if (!pendingProfileAvatar) {
    el.modalAvatarInitial.textContent = getProfileInitial(el.profileNameInput.value);
  }
});

el.btnPickProfilePhoto.addEventListener('click', () => {
  el.profilePhotoInput.click();
});

el.profilePhotoInput.addEventListener('change', async (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  try {
    pendingProfileAvatar = await fileToCompressedDataUrl(file, 240);
    syncModalAvatarPreview(pendingProfileAvatar, el.profileNameInput.value);
    showToast('Foto profil dipilih! Klik Simpan Profil');
  } catch (err) {
    showToast(err.message || 'Gagal memuat foto profil');
  }
  el.profilePhotoInput.value = '';
});

el.btnRemoveProfilePhoto.addEventListener('click', () => {
  pendingProfileAvatar = null;
  syncModalAvatarPreview(null, el.profileNameInput.value);
});

el.profileForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const nextName = el.profileNameInput.value.trim() || 'Ilham';
  state.profile = {
    name: nextName,
    avatar: pendingProfileAvatar
  };
  saveState(state);
  renderProfile();
  closeProfileModal();
  showToast(`Profil diperbarui: Hi, ${nextName}`);
});

el.btnExportCsv.addEventListener('click', () => {
  if (state.transactions.length === 0) {
    showToast('Belum ada data untuk di-export');
    return;
  }
  exportTransactionsToCSV(state.transactions, (type, catId) => getCategoryMeta(type, catId).label);
  showToast('Laporan CSV berhasil diunduh');
});

if (el.btnClearChat) {
  el.btnClearChat.addEventListener('click', () => {
    if (state.messages.length === 0) {
      showToast('Riwayat chat sudah bersih');
      return;
    }
    if (!confirm('Hapus semua riwayat chat? Data transaksi di Dashboard tetap aman.')) return;
    state.messages = [];
    saveState(state);
    renderChat();
    showToast('Riwayat chat dibersihkan');
  });
}

if (el.btnClearHistory) {
  el.btnClearHistory.addEventListener('click', () => {
    if (state.transactions.length === 0) {
      showToast('Riwayat transaksi sudah kosong');
      return;
    }
    if (!confirm('Bersihkan semua riwayat transaksi dan mulai ulang dari Rp0?')) return;
    state.transactions = [];
    activeWalletFilter = null;
    saveState(state);
    renderAll();
    showToast('Riwayat transaksi dibersihkan dari awal');
  });
}

el.btnResetDemo.addEventListener('click', () => {
  if (!confirm('Reset semua riwayat chat dan transaksi dari awal?')) return;
  state = createEmptyState(state.profile, state.theme);
  activeWalletFilter = null;
  saveState(state);
  applyTheme(state.theme);
  renderAll();
  showToast('Aplikasi diulang bersih dari awal');
});

el.btnTheme.addEventListener('click', () => {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  saveState(state);
  applyTheme(state.theme);
});

// Mobile tabs helper
function switchMobilePane(target) {
  document.querySelectorAll('.mobile-tab').forEach((t) => {
    const active = t.dataset.pane === target;
    t.classList.toggle('active', active);
    t.setAttribute('aria-selected', String(active));
  });
  el.paneChat.classList.toggle('active', target === 'chat');
  el.paneDashboard.classList.toggle('active', target === 'dashboard');
}

document.querySelectorAll('.mobile-tab').forEach((tab) => {
  tab.addEventListener('click', () => switchMobilePane(tab.dataset.pane));
});

// Quick Action Shortcuts on Dashboard
const quickActionsGrid = document.getElementById('quickActionsGrid');
if (quickActionsGrid) {
  quickActionsGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-qa]');
    if (!btn) return;
    const action = btn.dataset.qa;
    if (action === 'receipt') {
      openReceiptModal();
      return;
    }
    const templates = {
      expense: 'beli ',
      income: 'terima pemasukan ',
      transfer: 'pindah  dari bca ke gopay'
    };
    switchMobilePane('chat');
    el.chatInput.value = templates[action] || '';
    el.chatInput.focus();
    if (action === 'transfer') {
      el.chatInput.setSelectionRange(7, 7);
    }
    showToast('Lengkapi nominalnya lalu tekan Kirim');
  });
}

// Tabbed Analytics Switcher (Donut vs 7-Day Trend)
const chartTabs = document.getElementById('chartTabs');
const chartPanelDonut = document.getElementById('chartPanelDonut');
const chartPanelTrend = document.getElementById('chartPanelTrend');
if (chartTabs && chartPanelDonut && chartPanelTrend) {
  chartTabs.addEventListener('click', (e) => {
    const tab = e.target.closest('[data-chart]');
    if (!tab) return;
    const mode = tab.dataset.chart;
    chartTabs.querySelectorAll('.chart-tab').forEach((t) => {
      const active = t === tab;
      t.classList.toggle('active', active);
      t.setAttribute('aria-selected', String(active));
    });
    chartPanelDonut.classList.toggle('hidden', mode !== 'donut');
    chartPanelTrend.classList.toggle('hidden', mode !== 'trend');
  });
}

// Mobile overflow menu (⋮)
const btnMobileMenu = document.getElementById('btnMobileMenu');
const moreActionsMenu = document.getElementById('moreActionsMenu');
if (btnMobileMenu && moreActionsMenu) {
  btnMobileMenu.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = moreActionsMenu.classList.toggle('open');
    btnMobileMenu.setAttribute('aria-expanded', String(isOpen));
  });
  moreActionsMenu.addEventListener('click', () => {
    moreActionsMenu.classList.remove('open');
    btnMobileMenu.setAttribute('aria-expanded', 'false');
  });
  document.addEventListener('click', (e) => {
    if (!moreActionsMenu.contains(e.target) && e.target !== btnMobileMenu) {
      moreActionsMenu.classList.remove('open');
      btnMobileMenu.setAttribute('aria-expanded', 'false');
    }
  });
}

// Init
if (!VoiceNoteRecorder.isSupported()) {
  el.voiceSupportLabel.textContent = 'Mode Chat & Simulasi VN (browser tanpa Web Speech)';
}
applyTheme(state.theme);
renderAll();

// ==========================================
// PWA SERVICE WORKER & INSTALL PROMPT
// ==========================================
let deferredInstallPrompt = null;
const btnInstallApp = document.getElementById('btnInstallApp');

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  if (btnInstallApp) btnInstallApp.classList.remove('hidden');
});

if (btnInstallApp) {
  btnInstallApp.addEventListener('click', async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    const { outcome } = await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    if (outcome === 'accepted') {
      btnInstallApp.classList.add('hidden');
      showToast('🎉 Catat Pengeluaran berhasil di-install sebagai aplikasi!');
    }
  });
}

window.addEventListener('appinstalled', () => {
  if (btnInstallApp) btnInstallApp.classList.add('hidden');
  showToast('🎉 Catat Pengeluaran siap dibuka dari menu Aplikasi!');
});
