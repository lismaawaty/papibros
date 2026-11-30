# Papibros Frontend (MVP)

Frontend game **Papibros** — 2D action-adventure platformer ala Mario (tanpa pedang).
Stack: Vite + Phaser 3 (Web). API backend FastAPI di `http://localhost:8000`.

## Struktur

```
frontend/
├── index.html
├── vite.config.js
├── package.json
├── README.md
└── src/
    ├── main.js             # Phaser config + inisialisasi game
    ├── scenes/
    │   ├── Boot.js         # generate placeholder asset (warna blok)
    │   ├── Menu.js         # login/register + demo
    │   ├── Game.js         # level, collider, player, enemy, coin, goal
    │   └── Result.js       # hasil akhir + tombol kembali
    ├── entities/
    │   ├── Player.js       # gerak, lompat, double jump, coyote time
    │   └── Enemy.js        # patroli + deteksi tepi platform
    ├── ui/
    │   └── HUD.js          # timer, koin, nyawa
    └── systems/
        └── api.js          # fetch wrapper ke http://localhost:8000
```

## Cara run

Pastikan backend FastAPI sudah jalan di `http://localhost:8000` (jika belum, auth akan pakai mock agar demo tetap jalan).

```bash
cd papibros-mvp/frontend
npm install
npm run dev
```

Buka http://localhost:5173. Canvas tampil 960x540.

Build produksi:

```bash
npm run build
npm run preview
```

## Kontrol

- Kiri/Kanan: Arrow atau A / D
- Lompat: Spasi / Arrow Up / W (double jump tersedia)
- Tujuan: menyentuh goal (tangan merah di akhir level)

## Catatan

- Tidak ada file gambar asli; semua asset dibuat via Phaser Graphics (warna blok).
- Token JWT disimpan di memori + `localStorage` kunci `pb_token`.
- Error jaringan ditangani agar tidak blank screen.
