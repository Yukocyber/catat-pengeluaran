// Receipt Scanner Module
// Supports:
// 1. Uploading real receipt photos (compressed thumbnail for chat history)
// 2. Optional Gemini Vision API (gemini-2.5-flash) OCR directly from browser
// 3. Built-in realistic sample receipt generator for instant testing

const GEMINI_KEY_STORAGE = 'catatsuara_gemini_key';

export function getSavedGeminiKey() {
  try {
    return localStorage.getItem(GEMINI_KEY_STORAGE) || '';
  } catch {
    return '';
  }
}

export function saveGeminiKey(key) {
  try {
    if (key && key.trim()) {
      localStorage.setItem(GEMINI_KEY_STORAGE, key.trim());
    } else {
      localStorage.removeItem(GEMINI_KEY_STORAGE);
    }
  } catch {}
}

/**
 * Compress an image File to a lightweight JPEG DataURL
 */
export function fileToCompressedDataUrl(file, maxWidth = 720) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('File bukan gambar yang valid.'));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

const SAMPLE_RECEIPTS = [
  {
    merchant: 'KOPI KENANGAN - SUDIRMAN',
    payment: 'QRIS',
    items: [
      { name: 'Es Kopi Kenangan Mantan', price: 24000 },
      { name: 'Roti Coklat Klasik', price: 15000 }
    ]
  },
  {
    merchant: 'INDOMARET POINT JAKARTA',
    payment: 'ShopeePay',
    items: [
      { name: 'Indomie Goreng 2pcs', price: 6500 },
      { name: 'Susu Ultra Coklat 250ml', price: 7500 },
      { name: 'Air Mineral 1.5L', price: 6000 },
      { name: 'Tisu Wajah 180s', price: 14500 }
    ]
  },
  {
    merchant: 'SPBU PERTAMINA 31.129',
    payment: 'QRIS',
    items: [
      { name: 'Pertamax 92 (3.5L)', price: 48000 }
    ]
  }
];
let sampleIdx = 0;

/**
 * Render a realistic thermal receipt image onto a canvas for instant demo/testing
 */
export function generateSampleReceipt() {
  const sample = SAMPLE_RECEIPTS[sampleIdx % SAMPLE_RECEIPTS.length];
  sampleIdx += 1;

  const canvas = document.createElement('canvas');
  canvas.width = 360;
  canvas.height = 220 + sample.items.length * 28;
  const ctx = canvas.getContext('2d');

  // Thermal paper background
  ctx.fillStyle = '#faf9f5';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle paper border
  ctx.strokeStyle = '#e2e0d5';
  ctx.lineWidth = 2;
  ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);

  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 16px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(sample.merchant, canvas.width / 2, 36);

  ctx.font = '12px monospace';
  ctx.fillStyle = '#475569';
  ctx.fillText(new Date().toLocaleString('id-ID'), canvas.width / 2, 56);
  ctx.fillText('--------------------------------------', canvas.width / 2, 76);

  let y = 100;
  let total = 0;
  ctx.fillStyle = '#0f172a';
  ctx.font = '13px monospace';
  for (const item of sample.items) {
    total += item.price;
    ctx.textAlign = 'left';
    ctx.fillText(item.name.slice(0, 24), 22, y);
    ctx.textAlign = 'right';
    ctx.fillText(`Rp${item.price.toLocaleString('id-ID')}`, canvas.width - 22, y);
    y += 26;
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#475569';
  ctx.fillText('--------------------------------------', canvas.width / 2, y + 4);
  y += 28;

  ctx.font = 'bold 15px monospace';
  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'left';
  ctx.fillText('TOTAL', 22, y);
  ctx.textAlign = 'right';
  ctx.fillText(`Rp${total.toLocaleString('id-ID')}`, canvas.width - 22, y);

  y += 26;
  ctx.font = '12px monospace';
  ctx.fillStyle = '#0f766e';
  ctx.textAlign = 'left';
  ctx.fillText(`BAYAR: ${sample.payment}`, 22, y);
  ctx.textAlign = 'right';
  ctx.fillText('LUNAS', canvas.width - 22, y);

  const summaryText =
    sample.items.map((it) => `${it.name} ${it.price}`).join(', ') + ` pake ${sample.payment}`;

  return {
    dataUrl: canvas.toDataURL('image/jpeg', 0.9),
    merchant: sample.merchant,
    payment: sample.payment,
    total,
    extractedText: summaryText
  };
}

/**
 * Call Gemini Vision API (gemini-2.5-flash) to read a receipt image into a concise Indonesian line
 */
export async function analyzeReceiptWithGemini(dataUrl, apiKey) {
  const base64 = dataUrl.split(',')[1];
  const mimeMatch = dataUrl.match(/^data:(image\/[a-zA-Z+]+);base64,/);
  const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const prompt =
    'Baca struk belanja ini lalu ringkas menjadi 1 baris bahasa Indonesia yang siap dicatat sebagai transaksi keuangan. ' +
    'Format contoh: "kopi susu 24000, roti coklat 15000 pake qris" atau jika banyak item kecil gabungkan menjadi 1 total seperti "belanja indomaret 45500 pake qris". ' +
    'Balas HANYA teks ringkasannya saja tanpa penjelasan tambahan atau markdown.';

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: prompt },
            { inline_data: { mime_type: mimeType, data: base64 } }
          ]
        }
      ]
    })
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Gemini API gagal (${res.status}): ${errText.slice(0, 120)}`);
  }

  const json = await res.json();
  const text = json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!text) {
    throw new Error('AI tidak mengembalikan hasil teks dari struk.');
  }
  return text.replace(/^["'`]+|["'`]+$/g, '');
}
