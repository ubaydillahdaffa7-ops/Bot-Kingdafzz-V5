# Render

- Gunakan Web Service untuk dashboard/API Node yang persisten.
- Start Command: `npm start`. Render menyediakan `PORT` otomatis; aplikasi harus memakai nilai tersebut.
- Untuk sesi WhatsApp, pasang Persistent Disk dan arahkan lokasi sesi ke path mount yang sesuai. Source saat ini belum membaca `WA_SESSION_PATH` secara menyeluruh, jadi variabel itu belum otomatis memindahkan penyimpanan sesi.
- Tanpa persistent disk, file sesi lokal bisa hilang saat instance diganti/deploy/restart tertentu; pemulihan mungkin memerlukan pairing ulang.
- Jangan taruh Service Role Key pada frontend atau repo.
- Dashboard hosting saat ini read-only untuk API tertentu. Jangan mencoba mengaktifkan mutasi dengan menghapus pembatasan tanpa autentikasi owner.
