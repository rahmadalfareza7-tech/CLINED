# CLINED — Project Memory & Handoff Context

> Dokumen ini merangkum arsitektur, fitur yang sudah dibangun, preferensi pemilik proyek, aturan teknis wajib, dan status terakhir repository agar pengembangan dapat dilanjutkan mulus dari sesi/akun baru tanpa kehilangan konteks.

## 1. Ringkasan Proyek & Infrastruktur Produksi
- **Aplikasi**: CLINED — platform belajar web/PWA untuk mahasiswa kedokteran Indonesia (latihan soal UAB/UPI, flashcard, materi 20 BLOK, mini-games seperti Blok Lysis / Meja Jaga IGD / Rujuk Langka, sosial/leaderboard, affiliate perlengkapan FK, dan perpustakaan Textbook/Ebook berbayar).
- **Repository**: `https://github.com/rahmadalfareza7-tech/CLINED` (branch `main`).
- **Domain Produksi**: `https://www.clined.web.id`
- **Server VPS**: Ubuntu + Nginx + Node.js 22 + PostgreSQL di `/root/CLINED`.
- **Deploy 1 Perintah di VPS** (atau otomatis via GitHub Actions `.github/workflows/deploy.yml` setiap push ke `main` setelah GitHub Secrets `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY` diisi):
  ```bash
  cd /root/CLINED && npm run deploy
  ```
  Skrip `deploy.sh` otomatis menjalankan:
  - `git pull origin main`
  - Auto-konfigurasi Nginx upload (`/etc/nginx/conf.d/clined-upload.conf` → `client_max_body_size 160M` + proxy timeout `300s` untuk mencegah HTTP 413 saat upload PDF ebook/preview & bukti bayar)
  - Rebuild bundle produksi (`npm run build:bundles` → `dist/`)
  - Restart service Node CLINED.

---

## 2. Preferensi Pemilik Proyek (User Preferences)
- **Bahasa**: Bahasa Indonesia yang ringkas, langsung ke inti, jelas.
- **Gaya UI/UX**:
  - Bersih (*clean editorial*), tanpa kotak luar yang ramai, tanpa tabel kaku, tanpa watermark yang mengganggu halaman baca.
  - Nyaman di **Laptop/Desktop**, **HP (iPhone/Android)**, maupun **iPad** (termasuk mode PWA fullscreen / `viewport-fit=cover`).
  - Saat modal/popup fitur terbuka, `#floatingDashboardNav` wajib otomatis sembunyi agar tidak menutupi tombol.

---

## 3. Aturan Teknis & Quality Gate Wajib (Jangan Dilanggar!)
Setiap perubahan **WAJIB** lulus perintah verifikasi berikut sebelum commit & push:
```bash
set -o pipefail && node tools/build-bundles.mjs && node tools/check-quality.mjs && npm test
```
Perhatikan batasan ketat di `tools/check-quality.mjs` dan unit test:
1. **Batas CSS `!important`**: Ceiling `6750` (saat ini **`6625/6750`** setelah pembersihan `duel-native.css`) → **JANGAN PERNAH menambahkan `!important` baru** di file CSS mana pun.
2. **Strict CSP**: `script-src 'self'` (+ host Google AdSense). **DILARANG** menulis inline `<script>`, inline `<style>`, atau atribut `onclick=`/`onerror=`/`on*=` di HTML.
3. **Tanpa dependensi `node_modules` baru**: Lingkungan dev/test lokal tidak memiliki `node_modules` terpasang. Unit test (`tests/*.test.mjs`) tidak boleh mengimpor modul yang langsung `import 'pg'` tanpa guard/mock.
4. **Sinkronisasi Service Worker & Cache-Buster**:
   - Setiap perubahan frontend (CSS/JS/vendor), naikkan query `?v=...` di `app.html` (dan di import dinamis seperti `vendor/pdfjs/pdf.min.mjs?v=...`).
   - Naikkan `SW_VERSION` di `sw.js`, `APP_SW_VERSION` di `js/update-notice.js`, dan assertion exact string di `tests/meja-jaga-igd.test.mjs` (sekitar baris 565) — ketiganya **harus identik**.
   - Versi SW terakhir: **`v301-backup-notif-visual-fc`**.
5. **Pipa test**: Jangan pernah mem-pipe `npm test` tanpa `set -o pipefail`.

---

## 4. Fitur yang Sudah Dibangun & Lokasi Kode

### A. Monetisasi Google AdSense
- Publisher ID: `ca-pub-8813519618890548` (meta & script di `app.html`).
- Implementasi: `js/adsense.js` — slot di Beranda saat login awal + alur *"Try Again"* berhadiah nonton iklan di mini-game Blok Lysis.

### B. Etalase Affiliate Produk Anak FK (Shopee / Tokopedia)
- Migrasi DB: `db/migrations/052_affiliate_products.sql`.
- Frontend: `js/affiliate.js` + CSS terkait.
- Tampilan bersih tanpa kotak pembungkus luar, judul header cukup **"Affiliate"**, kartu persegi clean dengan foto utuh, auto-slide otomatis di Beranda yang tetap bisa digeser manual dengan sentuhan maupun drag mouse.
- Baris statistik Beranda (*Total soal, Bookmark, Riwayat, Nilai terbaik*) berada di bawah baris streak/XP.

### C. Perpustakaan Textbook / Ebook Berbayar & Ebook Catatan Blok
- **Migrasi DB**:
  - `db/migrations/053_textbooks_payments.sql` — tabel `textbooks`, `textbook_plans`, `textbook_orders`, `textbook_entitlements`.
  - `db/migrations/054_textbooks_mayar.sql` — dukungan provider `mayar`.
  - `db/migrations/055_textbooks_qris_manual.sql` — pembayaran `qris_manual` + `proof_storage_key`.
  - `db/migrations/056_textbooks_block_code.sql` — kolom `block_code` (20 BLOK) & kategori `catatan_blok`.
  - `db/migrations/057_textbooks_preview_pdf.sql` — kolom `preview_storage_key` untuk file PDF Preview terpisah.
- **Backend**:
  - `lib/textbooks.mjs` — katalog, order, entitlement, upload PDF/Preview/Cover/Bukti Bayar, streaming `206 Range` untuk PDF full (`serveFile` — `403` bila belum bayar) & PDF preview terpisah (`servePreview` — `/api/textbooks/:id/preview` dari `storage/textbooks/previews/`), panel Admin CRUD & verifikasi 1-klik.
  - `lib/mayar.mjs` — integrasi Mayar.id API V2 + verifikasi webhook live.
  - `lib/midtrans.mjs` — integrasi Midtrans Snap + verifikasi signature SHA-512.
  - `lib/app.mjs` — routing seluruh endpoint `/api/textbooks/*` dan `/api/admin/textbooks*`.
  - `local-server.mjs` — memblokir akses statis langsung ke direktori `storage/`.
- **Mode Pembayaran Aktif Saat Ini**:
  - Default memakai **QRIS CLINED Manual** (`assets/qris-clined.png`) sambil menunggu verifikasi akun Mayar.id selesai. User scan QRIS → upload bukti bayar (dikompres otomatis ke JPEG di browser lewat `compressImageForUpload` agar tidak pernah 413) → Admin verifikasi 1 klik di tab *Pesanan & Akses*.
  - Begitu akun Mayar.id aktif, cukup isi `MAYAR_API_KEY` (+ `MAYAR_WEBHOOK_TOKEN`, `MAYAR_IS_PRODUCTION=true`) di `.env` VPS, sistem otomatis beralih ke checkout otomatis Mayar.id.
- **Integrasi EBOOK CATATAN BLOK di 20 Halaman BLOK**:
  - Setiap halaman BLOK otomatis menampilkan banner `.block-ebook-banner` (*EBOOK CATATAN BLOK*) lewat `renderBlockEbookBanner` & `BLOCK_PAGE_MAP` di `js/textbooks.js`. Klik banner membuka katalog yang terfilter ke BLOK tersebut untuk preview atau beli.
- **PDF Reader (Self-Hosted Mozilla PDF.js v4.8.69)** — `js/textbooks.js`, `css/textbooks.css`, `vendor/pdfjs/pdf.min.mjs`:
  - **Tanpa Watermark**: semua watermark canvas & DOM sudah dihapus total atas permintaan user.
  - **Continuous Multi-Page Vertical Scroll**: semua halaman tersusun vertikal (`.tb-pages-col` + `.tb-page-slot`) dengan lazy rendering `IntersectionObserver` + eviction memori halaman jauh (`maxRenderedPages = 6` di iOS/iPadOS, `12` di desktop) dan pembersihan buffer canvas (`width = 0; height = 0`).
  - **Geser Bebas 4 Arah**: native scroll + pinch-zoom di layar sentuh (`touch-action: pan-x pan-y pinch-zoom`) dan drag mouse klik-tahan di desktop (`.is-grabbing`), tanpa clipping sisi kiri saat zoom.
  - **Privacy Shield**: layar otomatis hitam penuh pada shortcut screenshot (`PrintScreen`, `Cmd+Shift+3/4/5/6`, `Ctrl/Cmd+Shift+S`, `Ctrl/Cmd+P/S/U`, DevTools), `beforeprint`, `visibilitychange`, dan `blur` (khusus desktop pointer agar scroll sentuh HP tidak berkedip hitam).
  - **Immersive Full-Screen Chrome (Tanpa Footer Bar)**: header 1 baris ramping (`.tb-reader-bar`, glassmorphism) otomatis sembunyi saat scroll ke bawah (`chrome-hidden`) dan muncul kembali saat ketuk layar / scroll ke atas / hover tepi atas desktop; bar bawah lama dihapus total dan diganti indikator halaman mengambang kecil (`.tb-page-pill`) yang otomatis memudar saat diam.
  - **Search Words (Cari Kata di Ebook)**: tombol `🔍` (atau `Ctrl+F` / `Cmd+F`) membuka `.tb-search-bar` dengan pencarian live across all pages lewat `page.getTextContent()`, highlight kuning/oranye akurat (`.tb-hl-layer` / `.tb-hl.is-active`) yang otomatis mengikuti zoom, counter `x / N`, dan tombol lompat `▲` / `▼` (`Enter` / `Shift+Enter`).
  - **Interactive Daftar Isi (Clickable TOC On-Page + Drawer)**:
    - **On-page PDF Link Layer (`.tb-link-layer`)**: merender semua PDF Link Annotations internal (`page.getAnnotations()`, `dest` & `action`) agar tautan daftar isi asli PDF langsung lompat ke halaman + posisi vertikal (`XYZ`/`FitH`) yang tepat.
    - **Smart Text Daftar Isi Hotspots (`.tb-toc-hotspot`)**: untuk PDF tanpa hyperlink internal (seperti ekspor Canva/Word/Google Docs), otomatis mendeteksi halaman *Daftar Isi / Table of Contents* (termasuk heading berspasi, 2 kolom, judul multi-baris, maupun daftar materi tanpa nomor halaman), membuat setiap baris materi bisa diklik langsung, serta mengkalibrasi offset nomor halaman otomatis (memakai `getPageLabels()` + pencocokan judul materi).
    - **Drawer `☰ Daftar Isi` (`.tb-toc-drawer`)**: panel geser kiri yang bisa dibuka dari halaman mana saja, memuat bookmark PDF (`getOutline()`) atau hasil deteksi Daftar Isi halaman awal, lengkap dengan filter pencarian cepat, sorotan bab aktif, dan tombol mengambang **`↩ Kembali ke hal. X`** (`.tb-jump-back`) untuk balik cepat ke halaman Daftar Isi.
  - **Fast Page Loading (Range Streaming + Linearization + Priority Queue)**:
    - `js/textbooks.js`: `disableStream: true`, `disableRange: false`, `disableAutoFetch: true`, `rangeChunkSize` 512 KB (8x lebih sedikit round-trip HTTP daripada default 64 KB), preload `PDF.js` saat modal katalog/blok dibuka, langsung buka di `savedPage`, priority render queue jarak-terdekat (`pickNextQueuedPage`) dengan pembatalan otomatis halaman di luar layar (`cancelOffscreenRender`), parallel neighbor `prefetchPage`, `page.cleanup()` saat eviksi, batas DPR/pixel optimal (3.5M Apple Touch / 8M Desktop), & progress bar muat live.
    - `lib/textbooks.mjs` & `lib/pdf-linearize.mjs`: cache in-memory 20 detik untuk metadata buku, `fs.stat`, & akses positif (hilangkan ratusan query DB berulang saat burst HTTP 206 Range), header `X-Accel-Buffering: no`, `Cache-Control: private, max-age=300, no-transform`, `ETag`, `highWaterMark: 256KB`, serta auto-linearisasi Fast Web View via `qpdf --linearize` saat upload & saat `npm run deploy` (`tools/optimize-textbook-pdfs.mjs`).
    - `sw.js`: bypass Service Worker untuk semua request `Range` & `/api/textbooks/:id/(file|preview)` agar browser streaming langsung tanpa overhead IPC SW; timeout 20 detik untuk `/vendor/`.
    - `vendor/pdfjs/pdf.min.mjs` (`?v=4.8.69-iosfix2`): `maskFallback` memakai dedicated `{ willReadFrequently: true }` canvas (`_clinedMaskFb`) + loop integer luminance & skip piksel hitam murni.
  - **Fix Safari iPad/iPhone (Luminosity SMask + Safe Area)**:
    - `vendor/pdfjs/pdf.min.mjs` (import `?v=4.8.69-iosfix2`) sudah dipatch di `genericComposeSMask` dengan deteksi otomatis `_clinedPdfSvgFilterOk` + fallback CPU `maskFallback` untuk `Luminosity` & `Alpha` SMask. Ini memperbaiki bug WebKit/Safari iOS/iPadOS (yang tidak mendukung `CanvasRenderingContext2D.filter`) agar bayangan lembut kartu PDF tidak berubah menjadi kotak hitam pekat.
    - Canvas memakai default alpha (`getContext('2d')`, tanpa `{ alpha: false }`) + `background: '#ffffff'`, dengan batas area pixel Retina di perangkat Apple touch (`maxPixels = 3_500_000`).
    - `.tb-reader-layer` memakai `100dvh`, serta `.tb-reader-bar`, `.tb-pages-col`, dan `.tb-page-pill` memakai `env(safe-area-inset-top/bottom/left/right)` agar tidak tertindih status bar / notch / home indicator iPad & iPhone.

### D. Single-Device Login (Anti Multiple Login)
- File: `lib/session-policy.mjs`, `lib/http.mjs`, `lib/stream.mjs`, `js/app.js`, `js/social.js`, `js/online-sync.js`, `js/textbooks.js`, `tests/single-session.test.mjs`.
- Akun non-admin hanya diizinkan login di **1 perangkat aktif** pada satu waktu; login di perangkat baru otomatis menghapus sesi lama secara transaksional di DB dan menendang perangkat lama secara realtime lewat SSE (`kickOtherSessions`). Akun Admin dikecualikan.

### E. Optimasi Bandwidth VPS & UI Polish
- Kompresi gzip respons API/statis + pengurangan payload & frekuensi polling `/api/sync` hingga >90% (`33bab97`).
- Auto-rebuild `dist/` saat startup & pencegahan loop notifikasi `"Versi baru siap"` (`c7805db`).
- Auto-hide `#floatingDashboardNav` via CSS `:has(...)` + `MutationObserver` di `js/floating-nav.js` setiap kali popup/modal terbuka (`e15dc79`).

---

## 5. Status Terakhir Repository
- **Perubahan terakhir**: (1) Backup harian PostgreSQL otomatis gratis (`tools/backup-db.mjs` + `scripts/setup-backup-cron.sh` di `deploy.sh`, rotasi lokal 7 hari + upload Google Drive via `rclone`/OAuth2); (2) Notifikasi real-time SSE (`textbook_unlocked`) & Web Push saat Admin approve QRIS/grant akses + auto-unlock katalog tanpa refresh; (3) Visual lengkap (12 strip EKG kertas pink, 22 diagram vektor klinis, 40 foto klinis, 66 ilustrasi) + lightbox zoom pada seluruh 140 kartu Flashcard web; (4) Bersihkan 22 file sampah/duplikat di root repo & kurangi utang `!important` CSS (`6749 → 6625`).
- **`SW_VERSION`**: `v301-backup-notif-visual-fc`
- **Unit test**: **190/190 lulus** (`npm test`), quality gate (`node tools/check-quality.mjs`) & bundle build (`node tools/build-bundles.mjs`) bersih.
- **Hal opsional ke depan** (jika diminta user):
  - Aktivasi pembayaran otomatis **Mayar.id** di `.env` VPS setelah verifikasi akun Mayar.id disetujui.
  - Penambahan konten Ebook Catatan Blok & file Preview PDF 3 halaman dari panel Admin.
