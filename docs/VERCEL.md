# Vercel

Vercel cocok untuk frontend statis/landing page atau API singkat yang kompatibel serverless. **Jangan jalankan worker WhatsApp/Telegram persisten di Vercel.** Koneksi bot membutuhkan proses yang hidup terus dan penyimpanan sesi persisten. Worker harus berada di layanan Node persisten terpisah. Source ini belum dipisah penuh menjadi frontend Vercel dan worker mandiri.
