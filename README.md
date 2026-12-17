# CatatSuara — Aplikasi Pencatatan Keuangan via Voice Note & Chat

Aplikasi pencatatan keuangan pribadi berbahasa Indonesia yang mendukung **Voice Note**, **Chat Natural**, **Transfer Antar Dompet**, **Scan Foto Struk**, **Smart Insights**, dan **Export PDF/CSV/JSON**.

## Cara Menjalankan sebagai Aplikasi Desktop (Windows)
1. Klik dua kali **`CatatSuara.bat`** (atau **`launch-app.vbs`**) di folder proyek ini.
2. Server lokal otomatis berjalan di belakang layar (tanpa jendela terminal), lalu **CatatSuara** terbuka langsung dalam jendela aplikasi standalone.

## Cara Install sebagai Aplikasi PWA (Desktop / Android / iOS)
1. Jalankan `npm start` (atau `node server.js`) lalu buka `http://127.0.0.1:3456` di Chrome/Edge.
2. Klik tombol **`📲 Install App`** di pojok kanan atas (atau ikon *Install* di address bar browser).
3. CatatSuara akan terpasang di Start Menu / Home Screen dan mendukung mode *offline* melalui Service Worker.

## Perintah Pengujian
```bash
npm test
```
