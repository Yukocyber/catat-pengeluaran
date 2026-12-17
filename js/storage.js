// LocalStorage persistence, demo dataset, filtering, and CSV export

const STORAGE_KEY = 'catatsuara_v1_state';

function daysAgoISO(days, hour = 10, minute = 0) {
  const now = new Date();
  const d = new Date(now);
  d.setDate(d.getDate() - days);
  d.setHours(hour, minute, 0, 0);
  if (days === 0 && d.getTime() > now.getTime() - 15 * 60 * 1000) {
    return new Date(now.getTime() - (hour > 10 ? 30 : 90) * 60 * 1000).toISOString();
  }
  return d.toISOString();
}

export function createDemoState() {
  const transactions = [
    {
      id: 'demo_1',
      type: 'income',
      amount: 8500000,
      category: 'gaji',
      paymentMethod: 'BCA',
      title: 'Gajian Bulanan',
      rawText: 'gajian masuk 8,5jt ke bca',
      date: daysAgoISO(5, 9, 0),
      source: 'chat'
    },
    {
      id: 'demo_2',
      type: 'expense',
      amount: 350000,
      category: 'tagihan',
      paymentMethod: 'BCA',
      title: 'Token Listrik PLN',
      rawText: 'bayar token listrik 350rb via bca',
      date: daysAgoISO(4, 14, 15),
      source: 'voice'
    },
    {
      id: 'demo_3',
      type: 'expense',
      amount: 420000,
      category: 'tagihan',
      paymentMethod: 'BCA',
      title: 'Internet WiFi Bulanan',
      rawText: 'bayar wifi 420rb',
      date: daysAgoISO(4, 14, 16),
      source: 'voice'
    },
    {
      id: 'demo_4',
      type: 'expense',
      amount: 45000,
      category: 'transport',
      paymentMethod: 'GoPay',
      title: 'Gojek ke Kantor',
      rawText: 'gojek ke kantor 45rb pake gopay',
      date: daysAgoISO(2, 8, 30),
      source: 'voice'
    },
    {
      id: 'demo_5',
      type: 'expense',
      amount: 28000,
      category: 'makan',
      paymentMethod: 'QRIS',
      title: 'Kopi Kenangan',
      rawText: 'beli kopi kenangan 28rb pake qris',
      date: daysAgoISO(1, 13, 10),
      source: 'chat'
    },
    {
      id: 'demo_6',
      type: 'expense',
      amount: 65000,
      category: 'makan',
      paymentMethod: 'QRIS',
      title: 'Makan Siang Nasi Padang',
      rawText: 'makan siang nasi padang 65rb qris',
      date: daysAgoISO(0, 12, 20),
      source: 'voice'
    },
    {
      id: 'demo_7',
      type: 'income',
      amount: 1200000,
      category: 'freelance',
      paymentMethod: 'Mandiri',
      title: 'Proyek Desain Landing Page',
      rawText: 'terima bayaran freelance proyek desain 1.2jt transfer mandiri',
      date: daysAgoISO(1, 17, 45),
      source: 'chat'
    },
    {
      id: 'demo_8',
      type: 'expense',
      amount: 185000,
      category: 'belanja',
      paymentMethod: 'ShopeePay',
      title: 'Belanja Kebutuhan Indomaret',
      rawText: 'belanja indomaret 185rb shopeepay',
      date: daysAgoISO(0, 9, 15),
      source: 'chat'
    }
  ];

  const messages = [
    {
      id: 'msg_welcome',
      role: 'bot',
      text: 'Halo! Saya asisten Catat Pengeluaran. Tekan tombol mikrofon untuk merekam voice note, atau langsung chat santai seperti:\n• "beli kopi 28rb sama roti 15k pake qris"\n• "gajian masuk 8,5jt ke bca"\n• "cek saldo" atau "ringkasan hari ini"',
      timestamp: daysAgoISO(0, 8, 0)
    },
    {
      id: 'msg_demo_voice',
      role: 'user',
      source: 'voice',
      durationSec: 4,
      text: 'makan siang nasi padang 65rb qris',
      timestamp: daysAgoISO(0, 12, 20)
    },
    {
      id: 'msg_demo_bot',
      role: 'bot',
      text: 'Tercatat 1 pengeluaran! Kamu bisa klik kartu di bawah untuk ubah kategori atau nominal.',
      txIds: ['demo_6'],
      timestamp: daysAgoISO(0, 12, 20)
    }
  ];

  return {
    transactions,
    messages,
    monthlyBudget: 4000000,
    theme: 'light',
    profile: {
      name: 'Ilham',
      avatar: null
    }
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const demo = createDemoState();
      saveState(demo);
      return demo;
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
    return createDemoState();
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
