# DAFTAR & DEPLOY PERTAMA KALI

Tujuannya: game hidup di cloud, jadi tetap jalan walau laptop pembuat room dimatikan.
Waktu yang dibutuhkan: sekitar 15–25 menit. Semua gratis.

**Update:** multiplayer online sekarang pakai public MQTT broker, jadi **cukup Vercel + GitHub**.
Langkah Supabase dan Render di bawah ini **opsional** (untuk akun terpusat & leaderboard server). Render juga sekarang meminta kartu kredit, jadi boleh dilewati.

Aturan penting: **jangan kirim password DB, API token, atau isi `.env` ke chat mana pun.**
Nilai itu hanya diisi di browser masing-masing layanan.

---

## 1. GitHub (tempat kode disimpan)

1. Buka https://github.com/signup → buat akun.
2. Buka https://github.com/new → buat repository baru:
   - Nama: `papibros` (bebas).
   - Pilih **Private** saja.
   - **Jangan** centang “Add a README” / license / gitignore (kode sudah ada).
3. Salin URL repo, misalnya `https://github.com/USERNAME/papibros.git`.
4. Di folder proyek, jalankan:

```powershell
.\deploy.ps1
```

Ketika ditanya, tempel URL repo tadi. Skrip akan commit kode dan push.
`.env` tidak ikut karena sudah ada di `.gitignore`.

---

## 2. Supabase (database)

1. Buka https://supabase.com → **Start your project** / sign up (bisa pakai GitHub).
2. Klik **New project**, isi nama dan password database. Simpan password ini bacanya sendirian.
3. Setelah project jadi, buka **SQL Editor** → **New query**.
4. Copy seluruh isi file `database/schema.sql`, paste, lalu klik **Run**.
5. Buka **Project Settings → Database → Connection string → Session pooler**.
6. Salin connection string yang ada passwordnya. Formatnya seperti:
   `postgresql+psycopg://postgres.PROJECT:PASSWORD@HOST:5432/postgres?sslmode=require`
   Kalau yang ditampilkan `postgresql://...`, tambahkan `+psycopg` setelah `postgresql`.

Connection string ini dipakai di langkah Render. Jangan taruh di chat.

---

## 3. Render (backend REST + WebSocket)

1. Buka https://render.com → sign up (paling mudah pakai GitHub).
2. Di dashboard: **New + → Blueprint**.
3. Pilih repository `papibros` yang tadi di-push. Render akan membaca `render.yaml`.
4. Isi environment variables yang diminta:

| Key | Nilai |
|---|---|
| `DATABASE_URL` | connection string Supabase dari langkah 2 |
| `CORS_ORIGINS` | sementara `*`; nanti diganti URL Vercel |
| `GOOGLE_CLIENT_ID` | kosongkan dulu |
| `JWT_SECRET` | otomatis dibuat Render |

5. Klik **Apply** / **Create Resources**.
6. Tunggu sampai status **Live**. Buka `https://NAMA-API.onrender.com/health` → harus `{"status":"ok"}`.

Catatan: plan free Render tidur kalau idle. Request pertama setelah bangun bisa 20–30 detik.

---

## 4. Vercel (frontend)

1. Buka https://vercel.com/signup → sign up pakai GitHub.
2. **Add New → Project** → import repository `papibros`.
3. Atur:
   - **Root Directory**: `frontend`
   - **Framework Preset**: Vite
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Sebelum deploy, buka **Environment Variables** dan isi:

| Key | Nilai |
|---|---|
| `VITE_PUBLIC_ORIGIN` | nanti URL Vercel, mis. `https://papibros.vercel.app` |
| `VITE_PUBLIC_API` | `https://NAMA-API.onrender.com` |
| `VITE_PUBLIC_WS` | `wss://NAMA-API.onrender.com` |
| `VITE_GOOGLE_CLIENT_ID` | kosongkan dulu |

   Kalau URL Vercel belum tahu, deploy dulu sekali lalu tambahkan env dan **Redeploy**.
5. Deploy. Setelah live, catat URL finalnya.
6. Kembali ke Render → environment `CORS_ORIGINS` → ganti dengan URL Vercel tersebut → **Redeploy**.

---

## 5. Uji dari dua device / dua jaringan

1. Buka `https://URL-VERCEL-KAMU`.
2. Daftar akun di device A, buat room, salin link `/room/KODE`.
3. Buka link itu di device B (pakai hotspot HP supaya beda jaringan), daftar akun → otomatis masuk.
4. Game mulai otomatis.
5. Tutup browser device A / matikan laptop A → device B tetap lanjut dan jadi host.
6. Refresh di stage 2 → balik ke stage 2.

Kalau link masih mengandung `localhost`, berarti `VITE_PUBLIC_ORIGIN` belum terisi di Vercel — isi lalu redeploy.

---

## Ringkasan yang tidak boleh bocor

- Password database Supabase
- `DATABASE_URL` lengkap
- Render API key
- Vercel token
- Isi `.env`

Semua itu cukup ada di dashboard masing-masing. Kalau terlanjur kebablasen, ganti password DB dan generate ulang `JWT_SECRET`, lalu redeploy.
