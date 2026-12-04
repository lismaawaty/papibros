# PAPIBROS

Pixel platformer multiplayer lintas device. Tiga map berulang, boss tiap level ke-3, room tetap jalan walau laptop pembuatnya mati.

## Teknologi

| Bagian | Dipakai |
|---|---|
| Game | Phaser 3 + JavaScript |
| Build | Vite |
| Realtime room | MQTT public broker lewat WebSocket |
| Akun | Disimpan per-device (localStorage); mode server opsional |
| Deploy | Vercel |
| Backend opsional | FastAPI + Supabase Postgres (Render) |

## Alur main

1. Buka situs → **Daftar / Login** (akun tersimpan di device masing-masing).
2. Klik **BUAT ROOM ONLINE** → muncul kode 6 karakter.
3. Klik **SALIN** atau **BAGIKAN WA** → kirim link ke teman.
4. Teman buka link → daftar/login → otomatis masuk room.
5. Saat **2 pemain**, game mulai otomatis. Host keluar → pemain lain jadi host, game lanjut.
6. Stage 1 Hutan → 2 Rawa → 3 Guha + boss → 4 Hutan lagi, seterusnya.

## Alur sistem (singkat)

```text
[Pemain A] ─┐
            ├── topic MQTT: papibros/room/KODE ── posisi · stage · start
[Pemain B] ─┘

Vercel  → menyajikan game (HTML + JS)
Broker  → menghubungkan pemain tanpa server sendiri
```

Tidak ada `localhost` di link room, dan tidak perlu PC host menyala.

## Link

```text
https://papibros.vercel.app
https://papibros.vercel.app/ludo?room=C8YMVK
```

## Kontrol

`A/D` jalan · `W`/`↑` lompat · `Space` dodge · klik kiri serang · klik kanan parry.

## Detail

- `docs/PANDUAN_MULTIPLAYER.md` — cara main & deploy
- `docs/PANDUAN_DAFTAR_DEPLOY.md` — daftar akun cloud (opsional)
