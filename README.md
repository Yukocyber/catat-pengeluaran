# 🎙️ CatatSuara

**Catat keuangan pribadi secepat kirim voice note, chat santai, atau foto struk belanja.**

CatatSuara adalah aplikasi pencatatan keuangan berbahasa Indonesia yang dirancang ringan, *offline-first*, dan langsung siap pakai di **Android (APK)**, **Web / PWA**, maupun **Desktop Windows**.

- 🌐 **Buka Aplikasi Web (Live)**: [https://yukocyber.github.io/catat-suara/](https://yukocyber.github.io/catat-suara/)
- 📱 **Unduh APK Android Siap Instal**: [CatatSuara v1.0.0 APK (GitHub Releases)](https://github.com/Yukocyber/catat-suara/releases/latest)

---

## ✨ Fitur Utama

- **🎙️ Voice Note Bahasa Indonesia (`id-ID`)**  
  Rekam suara langsung dengan visualisasi *waveform* & transkrip real-time (Web Speech API), lengkap dengan tombol **Simulasi VN** untuk uji coba tanpa mikrofon.
- **💬 Chat Natural & Multi-Transaksi**  
  Paham gaya bahasa sehari-hari dan nominal singkatan/gaul (`rb`, `ribu`, `k`, `jt`, `juta`, `goceng`, `ceban`, `gocap`, `setengah juta`). Satu kalimat otomatis dipecah menjadi beberapa transaksi beserta kategori dan metode pembayarannya.
- **🔄 Transfer Antar Dompet**  
  Catat pemindahan dana antar rekening/e-wallet (*"pindah 500rb dari bca ke gopay"*, *"top up dana 200rb dari mandiri"*, *"tarik tunai 300rb dari bca"*) tanpa mengacaukan total pemasukan dan pengeluaran.
- **📷 Scan Foto Struk Belanja**  
  Unggah atau ambil foto struk langsung dari chat, tampilkan pratinjau di *bubble* chat, tersedia **Contoh Struk** bawaan serta integrasi opsional **Gemini Vision AI** untuk pembacaan struk otomatis.
- **📊 Dashboard Keuangan & Smart Insights**  
  Ringkasan Saldo Bersih, Pemasukan, Pengeluaran, **Saldo per Dompet & Rekening** (klik untuk filter riwayat), **Target Budget Bulanan**, grafik donut kategori, grafik tren 7 hari terakhir, serta proyeksi pengeluaran akhir bulan.
- **📄 Export & Backup Lengkap**  
  Cetak / simpan **Laporan PDF**, unduh **CSV** (Excel/Google Sheets), dan **Backup / Restore JSON**.

---

## 💡 Contoh Perintah Chat & Voice Note

| Contoh Ucapan / Chat | Hasil Otomatis |
| :--- | :--- |
| `beli kopi 28rb sama roti 15k pake qris` | 2 pengeluaran (`Makan & Minum`, `QRIS`) |
| `gajian masuk 8,5jt ke bca` | 1 pemasukan Rp8.500.000 (`Gaji`, `BCA`) |
| `parkir goceng cash` | 1 pengeluaran Rp5.000 (`Transportasi`, `Tunai`) |
| `pindah 500rb dari bca ke gopay` | Transfer dompet `BCA → GoPay` Rp500.000 |
| `cek saldo` / `cek dompet` | Menampilkan ringkasan saldo & semua dompet |
| `cek pengeluaran makan` | Rekap pengeluaran kategori Makan & Minum bulan ini |
| `set budget 5jt` | Mengubah target budget bulanan menjadi Rp5.000.000 |
| `ringkasan hari ini` / `hapus terakhir` | Rekap transaksi hari ini / batalkan catatan terakhir |

---

## 📲 Cara Instal & Menjalankan

### 1. Android (File APK Siap Instal)
1. Unduh file **`CatatSuara-v1.0.0.apk`** dari halaman [GitHub Releases](https://github.com/Yukocyber/catat-suara/releases/latest).
2. Buka file APK di HP Android dan klik **Instal** *(aktifkan izin "Install unknown apps" jika diminta)*.
3. Seluruh aset berjalan **offline** di dalam aplikasi dengan dukungan izin mikrofon & kamera/galeri.

### 2. Web / PWA (Android, iOS, & Desktop)
1. Buka [https://yukocyber.github.io/catat-suara/](https://yukocyber.github.io/catat-suara/) di Chrome, Edge, atau Safari.
2. Klik tombol **`📲 Install App`** di pojok kanan atas (atau *Add to Home Screen* di iOS).

### 3. Aplikasi Desktop Windows (Lokal)
1. Clone atau unduh repository ini.
2. Pastikan [Node.js](https://nodejs.org/) sudah terpasang, lalu klik dua kali **`CatatSuara.bat`** (atau **`launch-app.vbs`**).
3. Aplikasi akan otomatis terbuka dalam jendela *standalone* tanpa jendela terminal.

### 4. Mode Pengembangan & Pengujian
```bash
# Jalankan server lokal di http://127.0.0.1:3456
npm start

# Jalankan unit test parser NLP bahasa Indonesia
npm test
```

---

## 🗂️ Struktur Proyek

```text
catat-suara/
├── index.html                  # Antarmuka utama (Chat, Voice Note, Dashboard, Modal)
├── styles.css                  # Tema terang/gelap responsif
├── manifest.webmanifest        # Konfigurasi PWA
├── sw.js                       # Service Worker (cache offline)
├── js/
│   ├── app.js                  # Kontroler UI & alur interaksi utama
│   ├── parser.js               # Engine NLP keuangan bahasa Indonesia
│   ├── voice.js                # Perekam Voice Note (Web Speech API + MediaRecorder)
│   ├── receipt.js              # Scan Foto Struk & opsional Gemini Vision AI
│   ├── charts.js               # Grafik Donut SVG & Tren 7 Hari
│   ├── pdf-report.js           # Generator Laporan PDF siap cetak
│   └── storage.js              # LocalStorage, Multi-Dompet, Export CSV & Backup JSON
├── android/                    # Proyek native Android WebView (offline APK)
├── .github/workflows/          # CI/CD GitHub Actions otomatis build & rilis APK
├── tests/parser.test.mjs       # Unit test parser (node --test)
├── server.js                   # Server lokal ringan tanpa dependensi
├── CatatSuara.bat              # Peluncur Desktop App Windows
└── launch-app.vbs              # Peluncur background tanpa jendela terminal
```

---

## 🔒 Privasi Data
Seluruh data keuangan dan percakapan disimpan **100% lokal di perangkat kamu** (`localStorage`). Aplikasi ini tidak mengirim data transaksi ke server pihak ketiga mana pun *(kecuali jika kamu secara sukarela memasukkan Gemini API Key sendiri untuk fitur Scan Struk AI)*.
