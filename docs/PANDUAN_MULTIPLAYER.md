# MAIN BARENG — ONLINE PUBLIK

Belum punya akun cloud? Ikuti `docs/PANDUAN_DAFTAR_DEPLOY.md` dulu.

Room berjalan di **public MQTT broker**, bukan di komputer pembuat room dan bukan di server sendiri.
komputer host boleh dimatikan; room tetap hidup selama ada pemain di dalamnya. Tidak butuh akun Render/Supabase untuk main bareng.

Akun saat ini tersimpan per-device (mode lokal). Supabase/Render hanya diperlukan kalau nanti mau akun terpusat + leaderboard server.

## 1. Link room

Format:

```text
https://domain-kamu/ludo?room=C8YMVK
```

Format lama juga masih jalan:

```text
https://domain-kamu/room/C8YMVK
```

- Kode 6 karakter, tanpa key panjang.
- Huruf/angka yang membingungkan (`0/O`, `1/I`) tidak dipakai.
- Link lama `?room=CODE` masih diterima.
- Di WhatsApp, URL ditaruh di awal pesan supaya bisa diklik.

## 2. Alur main

1. Buka game → **DAFTAR** atau **LOGIN**.
2. Klik **BUAT ROOM ONLINE**.
3. Panel lobby muncul: kode room, jumlah pemain, tombol **SALIN**, **BAGIKAN WA**, **MULAI MAIN**, **BATAL**.
4. Kirim link ke teman.
5. Teman buka link → daftar/login → otomatis masuk room.
6. Saat 2 pemain masuk, server menghitung 3 detik lalu mulai otomatis.
7. Host bisa klik **MULAI MAIN** untuk main solo.
8. Kalau host keluar, host pindah ke pemain berikutnya dan game lanjut.
9. Refresh browser → masuk lagi di stage yang sama.

Room disimpan di database, jadi tidak hilang saat server restart.

## 3. Level

- Stage 1 — Hutan Tua
- Stage 2 — Rawa Bayang
- Stage 3 — Guha Raja + boss
- Stage 4 — Hutan Tua lagi (putaran 2), dst.

Boss muncul setiap kelipatan 3. Musuh makin cepat dan boss makin tebal tiap putaran.
Nyawa habis → layar Result. Tidak ada “tamat” setelah boss pertama.

## 4. Deploy (sekali saja)

Urutan: **Supabase → Render → Vercel**.

### 4a. Supabase

1. Buat project di https://supabase.com.
2. Buka **SQL Editor**, jalankan isi `database/schema.sql`.
3. Buka **Project Settings → Database → Connection string → Session pooler**.
4. Simpan URL itu (berisi password DB). Jangan commit ke Git.

### 4b. Backend (Render)

1. Push folder `papibros-mvp` ke GitHub.
2. Render → **New → Blueprint** → pilih repo (memakai `render.yaml`).
3. Isi env:

| Key | Value |
|---|---|
| `DATABASE_URL` | connection string Supabase tadi |
| `CORS_ORIGINS` | `https://domain-kamu` (boleh lebih dari satu, pisah koma) |
| `GOOGLE_CLIENT_ID` | opsional |
| `JWT_SECRET` | dibuat otomatis oleh Render |

4. Deploy, lalu cek `https://nama-api.onrender.com/health`.
5. Free tier Render tidur setelah idle; request pertama bisa lambat ~30 detik.

### 4c. Frontend (Vercel)

1. Vercel → **Add New Project** → repo yang sama.
2. **Root Directory**: `frontend`.
3. Framework: Vite. Build: `npm run build`. Output: `dist`.
4. Env:

| Key | Value |
|---|---|
| `VITE_PUBLIC_ORIGIN` | `https://domain-kamu` |
| `VITE_PUBLIC_API` | `https://nama-api.onrender.com` |
| `VITE_PUBLIC_WS` | `wss://nama-api.onrender.com` |
| `VITE_GOOGLE_CLIENT_ID` | opsional |

5. Deploy. `frontend/vercel.json` sudah mengatur `/room/CODE` agar tidak 404.
6. Custom domain: tambahkan di Vercel, arahkan DNS domain ke Vercel. Tanpa domain sendiri, pakai `https://nama-project.vercel.app`.

### 4d. Setelah deploy

Uji dari **dua jaringan berbeda** (mis. Wi-Fi rumah + hotspot HP):

- daftar akun di masing-masing device,
- buka link room,
- mulai otomatis,
- tutup host → pemain lain lanjut,
- refresh di stage 2 → kembali stage 2,
- selesaikan stage 3 → masuk stage 4 map Hutan.

## 5. Main LAN (lokal, tanpa internet)

1. Jalankan `run-lan.bat`.
2. Cari IP: `ipconfig | findstr IPv4`.
3. Buka `http://IP-LAPTOP:5173` di device lain.
4. Link room otomatis memakai IP LAN, bukan `localhost`.

## 6. Keamanan file .env

- `.env` berisi password database dan secret JWT. **Jangan pernah commit atau kirim ke orang lain.**
- `.gitignore` sudah menutup `.env`, `.venv`, `node_modules`, `dist`.
- Yang dibagikan hanya `.env.example` (isinya kosong/contoh).
- Kalau `.env` sempat terkirim, ganti password DB Supabase dan generate ulang `JWT_SECRET`, lalu deploy ulang.

## 7. Masalah umum

| Gejala | Perbaikan |
|---|---|
| Room tidak ditemukan | Pastikan backend sudah deploy dan `VITE_PUBLIC_API` benar. |
| Link berisi `localhost` | Isi `VITE_PUBLIC_ORIGIN` di Vercel, lalu redeploy. |
| WebSocket gagal | `VITE_PUBLIC_WS` harus `wss://`, bukan `https://`. |
| CORS error | `CORS_ORIGINS` di Render harus sama persis dengan domain Vercel. |
| Login 503 Google | Isi `GOOGLE_CLIENT_ID` dan `VITE_GOOGLE_CLIENT_ID`. |
| Data hilang setelah restart | `DATABASE_URL` masih menunjuk MySQL lokal, bukan Supabase. |
| Build Vercel 404 saat buka link room | Pastikan Root Directory `frontend` dan `vercel.json` ikut ter-deploy. |
