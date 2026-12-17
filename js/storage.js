// LocalStorage persistence, demo dataset, filtering, and CSV export

const STORAGE_KEY = 'catat_pengeluaran_v2_state';
const LEGACY_STORAGE_KEY = 'catatsuara_v1_state';

export function createEmptyState(keepProfile = null, keepTheme = 'light') {
  return {
    transactions: [],
    messages: [],
    monthlyBudget: 4000000,
    theme: keepTheme === 'dark' ? 'dark' : 'light',
    profile: {
      name: (keepProfile && keepProfile.name) ? keepProfile.name : 'Ilham',
      avatar: (keepProfile && keepProfile.avatar) ? keepProfile.avatar : null
    }
  };
}

export function createDemoState() {
  return createEmptyState();
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      // Preserve profile & theme if migrating from v1, but start with clean 0 transactions & 0 chat
      let migratedProfile = null;
      let migratedTheme = 'light';
      try {
        const oldRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
        if (oldRaw) {
          const oldParsed = JSON.parse(oldRaw);
          if (oldParsed && oldParsed.profile) migratedProfile = oldParsed.profile;
          if (oldParsed && oldParsed.theme === 'dark') migratedTheme = 'dark';
        }
      } catch {}
      const fresh = createEmptyState(migratedProfile, migratedTheme);
      saveState(fresh);
      return fresh;
    }
    const parsed = JSON.parse(raw);
    return {
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      messages: Array.isArray(parsed.messages) ? parsed.messages : [],
      monthlyBudget: Number(parsed.monthlyBudget) || 4000000,
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      profile: {
        name: (parsed.profile && typeof parsed.profile.name === 'string' && parsed.profile.name.trim()) ? parsed.profile.name.trim() : 'Ilham',
        avatar: parsed.profile && typeof parsed.profile.avatar === 'string' ? parsed.profile.avatar : null
      }
    };
  } catch {
    return createEmptyState();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('Gagal menyimpan ke localStorage:', err);
  }
}

export function filterTransactionsByPeriod(transactions, period) {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  return transactions.filter((tx) => {
    const d = new Date(tx.date);
    if (period === 'today') {
      return d >= startOfToday;
    }
    if (period === 'week') {
      const weekAgo = new Date(startOfToday);
      weekAgo.setDate(weekAgo.getDate() - 6);
      return d >= weekAgo;
    }
    if (period === 'month') {
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }
    return true;
  });
}

export function exportTransactionsToCSV(transactions, getCategoryLabel) {
  const headers = ['Tanggal', 'Jam', 'Tipe', 'Judul', 'Kategori', 'Metode', 'Nominal', 'Sumber', 'Catatan Asli'];
  const rows = transactions.map((tx) => {
    const d = new Date(tx.date);
    const dateStr = d.toLocaleDateString('id-ID');
    const timeStr = d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    const cols = [
      dateStr,
      timeStr,
      tx.type === 'income' ? 'Pemasukan' : tx.type === 'transfer' ? 'Transfer' : 'Pengeluaran',
      tx.title,
      getCategoryLabel(tx.type, tx.category),
      tx.paymentMethod,
      tx.type === 'income' ? tx.amount : tx.type === 'transfer' ? tx.amount : -tx.amount,
      tx.source === 'voice' ? 'Voice Note' : tx.source === 'receipt' ? 'Scan Struk' : 'Chat',
      tx.rawText || ''
    ];
    return cols.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',');
  });

  const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `catat-pengeluaran-laporan-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Aggregate net balance, income, and expense per payment method / wallet
 */
export function computeWalletBalances(transactions) {
  const map = new Map();
  const ensure = (name) => {
    if (!map.has(name)) {
      map.set(name, { name, balance: 0, income: 0, expense: 0, count: 0 });
    }
    return map.get(name);
  };

  for (const tx of transactions) {
    if (tx.type === 'transfer' && tx.fromWallet && tx.toWallet) {
      const fromW = ensure(tx.fromWallet);
      const toW = ensure(tx.toWallet);
      fromW.balance -= tx.amount;
      fromW.count += 1;
      toW.balance += tx.amount;
      toW.count += 1;
      continue;
    }
    const key = tx.paymentMethod || 'Tunai';
    const w = ensure(key);
    w.count += 1;
    if (tx.type === 'income') {
      w.income += tx.amount;
      w.balance += tx.amount;
    } else {
      w.expense += tx.amount;
      w.balance -= tx.amount;
    }
  }
  return Array.from(map.values()).sort((a, b) => Math.abs(b.balance) - Math.abs(a.balance));
}

export function exportBackupJSON(state) {
  const payload = {
    app: 'Catat Pengeluaran',
    version: 1,
    exportedAt: new Date().toISOString(),
    state
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `catat-pengeluaran-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseBackupJSON(rawText) {
  const parsed = JSON.parse(rawText);
  const candidate = parsed && parsed.state ? parsed.state : parsed;
  if (!candidate || !Array.isArray(candidate.transactions)) {
    throw new Error('Format file backup tidak valid.');
  }
  return {
    transactions: candidate.transactions,
    messages: Array.isArray(candidate.messages) ? candidate.messages : [],
    monthlyBudget: Number(candidate.monthlyBudget) || 4000000,
    theme: candidate.theme === 'dark' ? 'dark' : 'light',
    profile: {
      name: (candidate.profile && typeof candidate.profile.name === 'string' && candidate.profile.name.trim()) ? candidate.profile.name.trim() : 'Ilham',
      avatar: candidate.profile && typeof candidate.profile.avatar === 'string' ? candidate.profile.avatar : null
    }
  };
}
