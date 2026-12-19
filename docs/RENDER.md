# Render

- Gunakan Web Service untuk dashboard/API Node yang persisten.
- Start Command: `npm start`. Render menyediakan `PORT` otomatis; aplikasi harus memakai nilai tersebut.
- Untuk sesi WhatsApp, pasang Persistent Disk dan atur `WA_SESSION_PATH` ke direktori pada path mount. Kode koneksi memakai variabel ini untuk sesi WhatsApp utama; sesi jadibot tetap memakai direktori masing-masing di dalam proyek.
- Tanpa persistent disk, file sesi lokal bisa hilang saat instance diganti/deploy/restart tertentu; pemulihan mungkin memerlukan pairing ulang.
- Jangan taruh Service Role Key pada frontend atau repo.
- Telegram memakai Bot API polling terpisah dari command WhatsApp. Isi `TELEGRAM_BOT_TOKEN` di Environment Render atau `TELEGRAM.token` di `config.js`; jika keduanya diisi, Environment menang. Worker polling menonaktifkan webhook bot yang sama saat mulai, jadi jangan jalankan webhook lain dengan token yang sama.
- Dashboard hosting saat ini read-only untuk API tertentu. Jangan mencoba mengaktifkan mutasi dengan menghapus pembatasan tanpa autentikasi owner.
