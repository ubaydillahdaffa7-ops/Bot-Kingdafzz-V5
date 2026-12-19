# Database Supabase

1. Buka Supabase Dashboard dan pilih project.
2. Masuk ke **SQL Editor → New Query**.
3. Salin seluruh isi `supabase-schema.sql`, lalu jalankan.
4. Isi `SUPABASE_URL`, `SUPABASE_ANON_KEY`, dan (hanya jika backend memang menggunakannya) `SUPABASE_SERVICE_ROLE_KEY` pada environment server.

Tabel operasional mengaktifkan RLS dan tidak memberi akses tulis ke anon/authenticated. View publik hanya memuat ringkasan yang disanitasi. Jangan pernah memasukkan Service Role Key ke HTML, JavaScript browser, ZIP publik, atau log.

**Catatan integrasi:** source V3 saat ini belum mengimplementasikan seluruh operasi dashboard V4 terhadap tabel-tabel ini. SQL membuat skema aman; itu tidak berarti semua menu sudah terhubung otomatis.
