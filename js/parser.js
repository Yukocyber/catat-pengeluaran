// Indonesian Natural Language Financial Parser
// Supports slang amounts (goceng, ceban, rb, k, jt), multi-item sentences,
// auto-categorization, payment method detection, date detection, and chat commands.

export const CATEGORIES = {
  expense: [
    {
      id: 'makan',
      label: 'Makan & Minum',
      icon: '🍽️',
      color: '#f97316',
      keywords: [
        'makan', 'minum', 'kopi', 'coffee', 'cafe', 'kafe', 'teh', 'boba', 'es',
        'nasi', 'ayam', 'bakso', 'mie', 'mi', 'soto', 'sate', 'roti', 'kue',
        'jajan', 'snack', 'cemilan', 'sarapan', 'lunch', 'dinner', 'warteg',
        'padang', 'geprek', 'seblak', 'martabak', 'pizza', 'burger', 'ramen',
        'sushi', 'mixue', 'starbucks', 'kenangan', 'janji jiwa', 'fore', 'gofood',
        'grabfood', 'shopeefood', 'restoran', 'resto', 'warung', 'minuman', 'air mineral', 'galon',
        'goreng', 'gorengan', 'pisang', 'susu', 'jus', 'juice', 'latte', 'americano', 'matcha',
        'bubur', 'pecel', 'lalapan', 'siomay', 'batagor', 'pempek', 'cilok', 'donat', 'es krim'
      ]
    },
    {
      id: 'transport',
      label: 'Transportasi',
      icon: '🛵',
      color: '#3b82f6',
      keywords: [
        'bensin', 'pertamax', 'pertalite', 'bbm', 'solar', 'spbu', 'shell',
        'parkir', 'tol', 'e-toll', 'etoll', 'grab', 'gojek', 'gocar', 'goride',
        'maxim', 'indrive', 'ojol', 'ojek', 'taksi', 'bluebird', 'kereta', 'krl',
        'mrt', 'lrt', 'transjakarta', 'busway', 'bus', 'tiket pesawat', 'pesawat',
        'service motor', 'servis', 'ganti oli', 'cuci motor', 'cuci mobil', 'tambal ban'
      ]
    },
    {
      id: 'belanja',
      label: 'Belanja',
      icon: '🛍️',
      color: '#ec4899',
      keywords: [
        'belanja', 'beli', 'indomaret', 'alfamart', 'alfamidi', 'supermarket',
        'minimarket', 'tokopedia', 'shopee', 'lazada', 'blibli', 'tiktok shop',
        'baju', 'celana', 'sepatu', 'tas', 'skincare', 'sabun', 'shampoo', 'odol',
        'deterjen', 'tisu', 'elektronik', 'hp', 'charger', 'kabel', 'buku',
        'atk', 'parfum', 'kosmetik', 'baju', 'kaos', 'jaket', 'hoodie'
      ]
    },
    {
      id: 'tagihan',
      label: 'Tagihan & Rutin',
      icon: '⚡',
      color: '#eab308',
      keywords: [
        'listrik', 'pln', 'token', 'air', 'pdam', 'internet', 'wifi', 'indihome',
        'biznet', 'firstmedia', 'pulsa', 'paket data', 'kuota', 'telkomsel', 'xl',
        'indosat', 'byu', 'kos', 'kost', 'kontrakan', 'sewa', 'cicilan', 'kpr',
        'pajak', 'bpjs', 'asuransi', 'iuran', 'ipl', 'sampah', 'langganan',
        'spotify', 'netflix', 'youtube', 'icloud', 'chatgpt', 'hosting', 'domain'
      ]
    },
    {
      id: 'hiburan',
      label: 'Hiburan',
      icon: '🎮',
      color: '#8b5cf6',
      keywords: [
        'nonton', 'bioskop', 'xxi', 'cgv', 'cinepolis', 'konser', 'tiket',
        'game', 'topup', 'top up', 'steam', 'ml', 'valorant', 'ps', 'biliar',
        'karaoke', 'bowling', 'gym', 'fitness', 'futsal', 'badminton', 'renang',
        'liburan', 'wisata', 'hotel', 'staycation', 'nongkrong', 'hangout'
      ]
    },
    {
      id: 'kesehatan',
      label: 'Kesehatan',
      icon: '💊',
      color: '#14b8a6',
      keywords: [
        'obat', 'apotek', 'dokter', 'klinik', 'rumah sakit', 'rs', 'vitamin',
        'suplemen', 'medical', 'cek lab', 'gigi', 'dentist', 'kacamata', 'masker'
      ]
    },
    {
      id: 'sosial',
      label: 'Sosial & Keluarga',
      icon: '🤝',
      color: '#06b6d4',
      keywords: [
        'sedekah', 'infaq', 'zakat', 'donasi', 'kado', 'hadiah', 'kondangan',
        'amplop', 'orang tua', 'ortu', 'ibu', 'mama', 'bapak', 'ayah', 'adik',
        'kakak', 'traktir', 'patungan', 'arisan', 'sumbangan', 'tip'
      ]
    },
    {
      id: 'lainnya',
      label: 'Lainnya',
      icon: '📦',
      color: '#64748b',
      keywords: []
    }
  ],
  income: [
    {
      id: 'gaji',
      label: 'Gaji',
      icon: '💼',
      color: '#10b981',
      keywords: ['gaji', 'gajian', 'salary', 'upah', 'honor', 'bulanan', 'payroll']
    },
    {
      id: 'freelance',
      label: 'Freelance & Proyek',
      icon: '💻',
      color: '#059669',
      keywords: ['freelance', 'proyek', 'project', 'klien', 'client', 'jasa', 'komisi', 'fee', 'jualan', 'omzet', 'dagang', 'orderan']
    },
    {
      id: 'bonus',
      label: 'Bonus & THR',
      icon: '🎁',
      color: '#22c55e',
      keywords: ['bonus', 'thr', 'insentif', 'hadiah', 'cashback', 'reward', 'dikasih', 'angpao', 'uang saku', 'kiriman']
    },
    {
      id: 'investasi',
      label: 'Investasi & Dividen',
      icon: '📈',
      color: '#14b8a6',
      keywords: ['dividen', 'bunga', 'profit', 'saham', 'reksadana', 'crypto', 'cuan', 'return', 'sewa']
    },
    {
      id: 'pemasukan_lain',
      label: 'Pemasukan Lain',
      icon: '💰',
      color: '#10b981',
      keywords: []
    }
  ],
  transfer: [
    {
      id: 'transfer',
      label: 'Transfer Dompet',
      icon: '🔄',
      color: '#6366f1',
      keywords: ['pindah', 'transfer', 'topup', 'top up', 'tarik tunai', 'isi saldo']
    }
  ]
};

export const PAYMENT_METHODS = [
  { id: 'QRIS', keywords: ['qris', 'scan', 'barcode'] },
  { id: 'Tunai', keywords: ['cash', 'tunai', 'kontan', 'dompet'] },
  { id: 'BCA', keywords: ['bca', 'mbca', 'blu'] },
  { id: 'Mandiri', keywords: ['mandiri', 'livin'] },
  { id: 'BRI', keywords: ['bri', 'brimo'] },
  { id: 'BNI', keywords: ['bni', 'wondr'] },
  { id: 'Jago', keywords: ['jago', 'bank jago'] },
  { id: 'SeaBank', keywords: ['seabank', 'sea bank'] },
  { id: 'GoPay', keywords: ['gopay', 'go pay'] },
  { id: 'OVO', keywords: ['ovo'] },
  { id: 'DANA', keywords: ['dana'] },
  { id: 'ShopeePay', keywords: ['shopeepay', 'shopee pay', 'spay'] },
  { id: 'Kartu Kredit', keywords: ['cc', 'kartu kredit', 'credit card', 'paylater'] },
  { id: 'Transfer', keywords: ['transfer', 'tf', 'trf'] }
];

const INCOME_TRIGGERS = [
  'gaji', 'gajian', 'masuk', 'terima', 'dapat', 'dapet', 'dikasih', 'bonus',
  'thr', 'freelance', 'proyek', 'project', 'jualan', 'omzet', 'komisi', 'dividen',
  'cashback', 'refund', 'reimburse', 'pemasukan', 'income', 'cuan', 'profit',
  'kiriman', 'uang saku', 'bayaran', 'dibayar', 'honor'
];

const EXPENSE_TRIGGERS = [
  'beli', 'bayar', 'keluar', 'jajan', 'makan', 'minum', 'ongkir', 'ongkos',
  'topup', 'top up', 'isi', 'langganan', 'sewa', 'cicilan', 'sedekah', 'donasi',
  'traktir', 'belanja', 'habis', 'pengeluaran', 'expense', 'kirim ke', 'transfer ke'
];

const SLANG_AMOUNTS = [
  { pattern: /\bsetengah\s+juta\b/gi, value: 500000 },
  { pattern: /\bsejuta\b/gi, value: 1000000 },
  { pattern: /\bseratus\s+ribu\b/gi, value: 100000 },
  { pattern: /\bseribu\b/gi, value: 1000 },
  { pattern: /\bseceng\b/gi, value: 1000 },
  { pattern: /\bgopek\b/gi, value: 500 },
  { pattern: /\bgoceng\b/gi, value: 5000 },
  { pattern: /\bceban\b/gi, value: 10000 },
  { pattern: /\bnoban\b/gi, value: 20000 },
  { pattern: /\bgocap\b/gi, value: 50000 },
  { pattern: /\bcepek\b/gi, value: 100000 }
];

export function getCategoryMeta(type, categoryId) {
  const list = CATEGORIES[type] || CATEGORIES.expense;
  return list.find((c) => c.id === categoryId) || list[list.length - 1];
}

export function formatRupiah(amount) {
  const num = Math.round(Number(amount) || 0);
  const sign = num < 0 ? '-' : '';
  return `${sign}Rp${Math.abs(num).toLocaleString('id-ID')}`;
}

/**
 * Detect chat commands like "cek saldo", "ringkasan", "hapus terakhir"
 */
export function detectCommand(rawText) {
  const text = rawText.trim().toLowerCase();
  if (/^(hapus|undo|batal|batalkan)\s*(terakhir|barusan|tadi)?$/.test(text)) {
    return { type: 'undo' };
  }
  if (/^(set|atur|ubah|ganti)\s+budget\b/.test(text)) {
    const amt = extractAmount(text);
    if (amt && amt.amount > 0) {
      return { type: 'set_budget', amount: amt.amount };
    }
  }
  if (/^(cek\s*(dompet|rekening|wallet)|saldo\s*(dompet|rekening|semua\s*rekening|wallet))/.test(text)) {
    return { type: 'wallets' };
  }
  if (/^(cek\s*pengeluaran|berapa\s*(pengeluaran|habis|total)|total\s*(pengeluaran|makan|minum|transport|belanja|tagihan|hiburan|kesehatan|sosial))/.test(text)) {
    const matchedCat = detectCategory(text, 'expense');
    if (matchedCat && matchedCat !== 'lainnya') {
      return { type: 'category_query', categoryId: matchedCat };
    }
  }
  if (/^(cek\s*saldo|saldo|berapa\s*saldo|sisa\s*uang)/.test(text)) {
    return { type: 'balance' };
  }
  if (/^(ringkasan|rekap|laporan|summary|pengeluaran\s*hari\s*ini|hari\s*ini)/.test(text)) {
    return { type: 'summary' };
  }
  if (/^(help|bantuan|cara\s*pakai|contoh)/.test(text)) {
    return { type: 'help' };
  }
  return null;
}

/**
 * Extract date offset from text (kemarin, lusa lalu, etc.)
 */
function detectDateISO(text, now = new Date()) {
  const lower = text.toLowerCase();
  const d = new Date(now);
  if (/\b2\s*hari\s*lalu\b|\bkemarin\s*lusa\b/.test(lower)) {
    d.setDate(d.getDate() - 2);
  } else if (/\bkemarin\b|\bsemalam\b/.test(lower)) {
    d.setDate(d.getDate() - 1);
  }
  return d.toISOString();
}

/**
 * Extract payment method from text
 */
function detectPaymentMethod(text, fallback = 'Tunai') {
  const lower = text.toLowerCase();
  for (const pm of PAYMENT_METHODS) {
    for (const kw of pm.keywords) {
      const re = new RegExp(`\\b${kw.replace(/\s+/g, '\\s+')}\\b`, 'i');
      if (re.test(lower)) {
        return pm.id;
      }
    }
  }
  return fallback;
}

/**
 * Extract amount from a single clause.
 * Returns { amount, rawMatch } or null.
 */
export function extractAmount(clause) {
  // 1. Check slang amounts first
  for (const slang of SLANG_AMOUNTS) {
    slang.pattern.lastIndex = 0;
    const m = slang.pattern.exec(clause);
    if (m) {
      return { amount: slang.value, rawMatch: m[0] };
    }
  }

  // 2. Match numeric patterns with optional Rp prefix and unit suffix
  // Examples: "28rb", "15k", "8,5 juta", "1.2jt", "Rp 150.000", "25000", "350 ribu"
  const numRegex = /(?:rp\.?\s*)?(\d{1,3}(?:\.\d{3})+|\d+(?:[.,]\d+)?)\s*(jt|juta|rb|ribu|k|m)?\b/gi;
  let match;
  let best = null;

  while ((match = numRegex.exec(clause)) !== null) {
    const rawNum = match[1];
    const unit = (match[2] || '').toLowerCase();

    // Skip likely dates/times or quantities like "2 hari lalu", "jam 10", "3x"
    const after = clause.slice(match.index + match[0].length, match.index + match[0].length + 12).toLowerCase();
    const before = clause.slice(Math.max(0, match.index - 8), match.index).toLowerCase();
    if (!unit && /^\s*(hari|jam|menit|detik|bulan|tahun|minggu|pcs|buah|porsi|gelas|bungkus|orang|x)\b/.test(after)) {
      continue;
    }
    if (!unit && /\b(jam|pukul|tgl|tanggal)\s*$/.test(before)) {
      continue;
    }

    let value = 0;
    if (unit === 'jt' || unit === 'juta' || unit === 'm') {
      const normalized = rawNum.replace(/\./g, (m, offset, str) => {
        // If format is "1.5" (one dot and <=2 digits after), treat as decimal
        const parts = str.split('.');
        if (parts.length === 2 && parts[1].length <= 2) return '.';
        return '';
      }).replace(',', '.');
      value = Math.round(parseFloat(normalized) * 1_000_000);
    } else if (unit === 'rb' || unit === 'ribu' || unit === 'k') {
      const normalized = rawNum.replace(',', '.');
      value = Math.round(parseFloat(normalized) * 1_000);
    } else {
      // Plain number: "150.000" or "25000" or "25,000"
      if (/^\d{1,3}(\.\d{3})+$/.test(rawNum)) {
        value = parseInt(rawNum.replace(/\./g, ''), 10);
      } else if (/^\d{1,3}(,\d{3})+$/.test(rawNum)) {
        value = parseInt(rawNum.replace(/,/g, ''), 10);
      } else {
        value = Math.round(parseFloat(rawNum.replace(',', '.')));
      }
      // Guard: tiny standalone numbers without currency/unit (like "beli 2 kopi 30rb") shouldn't beat "30rb"
      if (value < 100 && !/^rp/i.test(match[0])) {
        continue;
      }
    }

    if (value > 0) {
      best = { amount: value, rawMatch: match[0] };
      // Prefer the first valid currency-bearing number in this clause
      if (unit || value >= 500) break;
    }
  }

  return best;
}

/**
 * Determine transaction type (income vs expense)
 */
function detectType(clause, globalType = null) {
  const lower = clause.toLowerCase();
  let incomeScore = 0;
  let expenseScore = 0;

  for (const kw of INCOME_TRIGGERS) {
    if (new RegExp(`\\b${kw}\\b`, 'i').test(lower)) incomeScore += 2;
  }
  for (const kw of EXPENSE_TRIGGERS) {
    if (new RegExp(`\\b${kw}\\b`, 'i').test(lower)) expenseScore += 2;
  }

  if (incomeScore > expenseScore) return 'income';
  if (expenseScore > incomeScore) return 'expense';
  return globalType || 'expense';
}

/**
 * Determine best matching category
 */
function detectCategory(clause, type) {
  const lower = clause.toLowerCase();
  const list = CATEGORIES[type] || CATEGORIES.expense;
  let bestId = list[list.length - 1].id;
  let bestScore = 0;

  for (const cat of list) {
    let score = 0;
    for (const kw of cat.keywords) {
      const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
      if (new RegExp(`\\b${escaped}\\b`, 'i').test(lower)) {
        score += kw.includes(' ') ? 3 : 2;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestId = cat.id;
    }
  }

  return bestId;
}

/**
 * Clean clause into a neat human-readable title
 */
function cleanDescription(clause, rawAmountMatch, paymentMethod) {
  let desc = clause;
  if (rawAmountMatch) {
    desc = desc.replace(rawAmountMatch, ' ');
  }

  // Remove payment phrases like "pake qris", "via bca", "ke mandiri"
  desc = desc.replace(/\b(pake|pakai|via|lewat|dengan|ke|dari|di)\s+(qris|cash|tunai|kontan|bca|mandiri|bri|bni|jago|seabank|gopay|ovo|dana|shopeepay|spay|transfer|tf|kartu kredit|cc)\b/gi, ' ');
  desc = desc.replace(/\b(qris|cash|tunai|gopay|ovo|dana|shopeepay)\b/gi, ' ');
  // Remove leading filler verbs/conjunctions
  desc = desc.replace(/^\s*(tadi|barusan|baru\s+aja|kemarin|hari\s+ini|habis|abis|saya|aku|gue|gw|barusan)\s+/gi, '');
  desc = desc.replace(/\b(tadi\s+pagi|tadi\s+siang|tadi\s+sore|tadi\s+malam|kemarin|hari\s+ini|sebesar|senilai|harganya|harga|total|rp\.?)\b/gi, ' ');
  desc = desc.replace(/[,;]+/g, ' ').replace(/\s+/g, ' ').trim();

  if (!desc) {
    return paymentMethod ? `Transaksi (${paymentMethod})` : 'Transaksi';
  }

  // Capitalize first letter
  return desc.charAt(0).toUpperCase() + desc.slice(1);
}

/**
 * Split multi-item Indonesian sentences into clauses if each clause contains an amount.
 */
function splitClauses(text) {
  // Split on newline, semicolon, or conjunctions ("dan", "sama", "terus", "trus", "plus", ",")
  const candidates = text
    .split(/\n+|;|\s+(?:sama|dan|terus|trus|lalu|plus)\s+|,\s+(?=[a-zA-Z])/i)
    .map((s) => s.trim())
    .filter(Boolean);

  if (candidates.length <= 1) return [text.trim()];

  // Only keep the split if at least 2 parts have their own amounts
  const withAmount = candidates.filter((c) => extractAmount(c) !== null);
  if (withAmount.length >= 2) {
    return candidates;
  }

  return [text.trim()];
}

/**
 * Detect wallet-to-wallet transfer like:
 * - "pindah 500rb dari bca ke gopay"
 * - "top up gopay 200rb dari bca"
 * - "tarik tunai 300rb dari mandiri"
 */
export function parseTransferClause(text, globalDate, source = 'chat') {
  const lower = text.toLowerCase();
  const isTransferIntent = /\b(pindah|pindahin|transfer|tf|trf|top\s*up|topup|isi\s*saldo|tarik\s*tunai|ambil\s*cash)\b/i.test(lower);
  if (!isTransferIntent) return null;

  const amtResult = extractAmount(text);
  if (!amtResult || amtResult.amount <= 0) return null;

  // Find all payment methods mentioned with their string positions
  const found = [];
  for (const pm of PAYMENT_METHODS) {
    if (pm.id === 'Transfer') continue;
    for (const kw of pm.keywords) {
      const re = new RegExp(`\\b${kw.replace(/\s+/g, '\\s+')}\\b`, 'i');
      const m = re.exec(lower);
      if (m) {
        found.push({ id: pm.id, index: m.index, kw });
        break;
      }
    }
  }
  found.sort((a, b) => a.index - b.index);

  // Explicit "dari X" and "ke Y" matching
  let fromWallet = null;
  let toWallet = null;

  const dariMatch = /\bdari\s+([a-z0-9\s]{2,18})/i.exec(lower);
  if (dariMatch) {
    fromWallet = detectPaymentMethod(dariMatch[1], null);
  }
  const keMatch = /\bke\s+([a-z0-9\s]{2,18})/i.exec(lower);
  if (keMatch) {
    toWallet = detectPaymentMethod(keMatch[1], null);
  }

  // "tarik tunai 300rb dari bca" -> toWallet = Tunai
  if (/\b(tarik\s*tunai|ambil\s*cash|ambil\s*tunai)\b/i.test(lower)) {
    toWallet = 'Tunai';
    if (!fromWallet && found.length > 0) {
      const nonCash = found.find((f) => f.id !== 'Tunai');
      if (nonCash) fromWallet = nonCash.id;
    }
  }

  // "top up gopay 200rb dari bca" -> toWallet is wallet right after top up
  const topupMatch = /\b(?:top\s*up|topup|isi\s*saldo)\s+([a-z0-9\s]{2,18})/i.exec(lower);
  if (topupMatch && !toWallet) {
    const candidate = detectPaymentMethod(topupMatch[1], null);
    if (candidate && candidate !== fromWallet) toWallet = candidate;
  }

  // Fallback to positional order if 2 distinct wallets were mentioned
  if ((!fromWallet || !toWallet) && found.length >= 2) {
    if (!fromWallet) fromWallet = found[0].id;
    if (!toWallet) {
      const other = found.find((f) => f.id !== fromWallet);
      if (other) toWallet = other.id;
    }
  }

  if (!fromWallet || !toWallet || fromWallet === toWallet) return null;

  return {
    id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    type: 'transfer',
    amount: amtResult.amount,
    category: 'transfer',
    fromWallet,
    toWallet,
    paymentMethod: `${fromWallet} → ${toWallet}`,
    title: `Transfer ${fromWallet} ke ${toWallet}`,
    rawText: text,
    date: globalDate,
    source
  };
}

/**
 * Main entry point: parse Indonesian natural text into 1+ transactions.
 */
export function parseFinancialText(rawText, options = {}) {
  const text = (rawText || '').trim();
  if (!text) return { transactions: [], command: null };

  const command = detectCommand(text);
  if (command) {
    return { transactions: [], command };
  }

  const now = options.now ? new Date(options.now) : new Date();
  const globalDate = detectDateISO(text, now);

  // Check wallet-to-wallet transfer first
  const transferTx = parseTransferClause(text, globalDate, options.source || 'chat');
  if (transferTx) {
    return { transactions: [transferTx], command: null };
  }

  const globalPayment = detectPaymentMethod(text, 'Tunai');
  const globalType = detectType(text, 'expense');

  const clauses = splitClauses(text);
  const transactions = [];

  for (const clause of clauses) {
    const amtResult = extractAmount(clause);
    if (!amtResult || amtResult.amount <= 0) continue;

    const type = detectType(clause, globalType);
    const category = detectCategory(clause, type);
    const paymentMethod = detectPaymentMethod(clause, globalPayment);
    const title = cleanDescription(clause, amtResult.rawMatch, paymentMethod);

    transactions.push({
      id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      type,
      amount: amtResult.amount,
      category,
      paymentMethod,
      title,
      rawText: clause,
      date: globalDate,
      source: options.source || 'chat'
    });
  }

  return { transactions, command: null };
}
