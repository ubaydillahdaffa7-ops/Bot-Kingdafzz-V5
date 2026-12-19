# DAFZZ BOT V4

Paket pengembangan berbasis source Bot V3. Semua plugin/handler lama dipertahankan dan engine WhatsApp `zapo-js` tidak diganti. Lihat `docs/AUDIT-V3.md` untuk audit dan batasan yang belum selesai.

## Persyaratan

- Node.js >=20
- npm
- Ruang kosong disarankan minimal 1 GB
- Untuk Termux, perhatikan batasan dependency native di `docs/TERMUX.md`

## Instalasi umum

```sh
npm install
cp .env.example .env
npm start
```

Di Android, `cp` juga tersedia pada Termux. Edit `.env` dengan editor teks dan jangan membagikan file tersebut.

## Environment

- `SUPABASE_URL`, `SUPABASE_ANON_KEY`: koneksi Supabase.
- `SUPABASE_SERVICE_ROLE_KEY`: rahasia backend saja; jangan masukkan ke browser atau repositori.
- `PORT`: port server; Render mengisi otomatis.
- `DASHBOARD_PASSWORD`: wajib diisi dengan password panjang minimal 12 karakter. Semua API dashboard dilindungi password owner.
- `WA_SESSION_PATH`: lokasi sesi WhatsApp utama; dibaca oleh engine saat membuat/membuka sesi.
- `TELEGRAM_BOT_TOKEN`: mengaktifkan worker Telegram Bot API dasar (polling, /start, /help, /ping, /status). Ini bukan pairing akun Telegram pribadi.
- `BOT_NAME`, `BOT_PREFIX`, `OWNER_NUMBER`: override nilai konfigurasi setelah `local.config.js`.

## Supabase

Jalankan `database/supabase-schema.sql` melalui Supabase Dashboard → SQL Editor → New Query. Lihat `database/README.md`. Dashboard membaca tabel yang diekspos PostgREST. Operasi tulis memerlukan `SUPABASE_SERVICE_ROLE_KEY` di server dan hanya dapat dilakukan setelah autentikasi dashboard. Jangan pernah mengekspos key tersebut ke browser.

## Jalankan bot tanpa dashboard

Gunakan paket terpisah `downloads/Dafzz-Bot-Scripts.zip`. Paket tersebut memakai `bot-start.js` untuk mematikan dashboard dan hanya menjalankan bot. Lihat README di dalam ZIP tersebut.

## Hosting

- Render: gunakan Web Service, Start Command `npm start`, dan Persistent Disk untuk sesi. Detail di `docs/RENDER.md`.
- Vercel: hanya frontend/landing page; jangan jalankan worker bot persisten. Detail di `docs/VERCEL.md`.
- Hosting Web Service/container lain: lihat `docs/WEB-SERVICE-PORTABILITY.md`. Termux/Linux/localhost: lihat file panduan terkait di `docs/`.

## Status fitur V4

Dashboard lama memiliki tujuh menu, tetapi sejumlah operasi tulis di hosting dibatasi. QR/pairing WhatsApp belum diuji dengan akun nyata. Koneksi Telegram Bot API dan seluruh integrasi tabel Supabase V4 belum selesai. Jangan menganggap variabel `.env` otomatis mengaktifkan fitur yang belum diimplementasikan.
