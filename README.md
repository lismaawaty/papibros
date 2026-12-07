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
| Leaderboard | Supabase Postgres, cadangan GitHub JSON |
| Backend opsional | FastAPI + Supabase Postgres (Render) |

## Alur main

1. Buka situs → **Daftar / Login** (akun tersimpan di device masing-masing).
2. Klik **BUAT ROOM ONLINE** → muncul kode 6 karakter.
3. Klik **SALIN** atau **BAGIKAN WA** → kirim link ke teman.
4. Teman buka link → daftar/login → otomatis masuk room.
5. Saat **2 pemain**, game mulai otomatis. Host keluar → pemain lain jadi host, game lanjut.
6. Stage 1 Hutan → 2 Rawa → 3 Guha + boss → 4 Hutan lagi, seterusnya.

## Alur cerita

Seorang petualang tiba di **Hutan Tua** saat malam. Di sana ia bertemu **Elder Rowan**, yang memintanya membersihkan hutan dari musuh dan mengumpulkan koin. Petualang itu lalu bertarung dengan goblin-goblin di platform hutan memakai **serangan, dodge, dan parry**, sambil mengumpulkan koin untuk menyelesaikan misi.

**1. Tujuan besar dan alasan koin dibutuhkan**
Koin yang berserakan di hutan adalah pecahan **Koin Bulan**, segel kuno yang menjaga Hutan Tua dari kegelapan. Segelnya retak, sehingga makhluk-makhluk jahat bermunculan setiap malam. Elder Rowan butuh koin-koin itu untuk menyegel ulang hutan.

**2. Musuh utama dan bos**
Goblin hanyalah pasukan awal. Bos Hutan Tua adalah **Raja Goblin Grak**. Dalang di belakangnya adalah **Penyihir Bayangan**, mantan murid Elder Rowan yang ingin menguasai kekuatan bulan.

**3. Level berikutnya**
Hutan Tua → Gua Kristal → Rawa Berkabut → **Benteng Bulan** (markas Penyihir Bayangan).

**4. Hubungan dengan “Papi Bros”**
Papi Bros adalah dua bersaudara petualang. Pemain 1 dan pemain 2 (mode 2 player lokal dan room online) adalah kedua saudara itu, yang bertarung bersama.

> Implementasi saat ini memakai 3 map yang berulang — Hutan Tua, Rawa, Guha — dengan bos tiap level ke-3. Gua Kristal dan Benteng Bulan adalah arah cerita untuk level berikutnya.

## Bos tiap putaran

1. **Raja Goblin Grak** — charge & shockwave.
2. **Raja Tulang** — serangan pedang; minion-nya tetap skeleton archer.
3. **Raja Zombie** — menyembuh 1 bar tiap 4 detik.
4. **Raja Slime** — summon minion setiap kali terkena serangan.
5. **Naga Merah** — adaptif mengikuti gerakan pemain; semburan mematikan tapi bisa di-dodge tepat waktu; hanya bisa dikalahkan lewat **titik lemah di belakang leher**.

## Animasi & latar

Semua karakter — hero, 5 bos, dan 4 jenis minion — memakai spritesheet animasi 128×128 dengan lima aksi: `idle`, `move`, `attack`, `hurt`, dan `special`. Totalnya 560 frame yang dibuat otomatis dari satu PNG per karakter; tiap frame diberi gerak badan, squash/stretch, lunge, serta overlay slash/aura. Semua frame dibungkus satu spritesheet WebP per karakter (grid 8 kolom, total ±280 KB) agar tetap ringan di HP.

```bash
python tools/make_animations.py
```

Latar ikut berubah mengikuti bos yang aktif: hutan goblin, kripta tulang, kuburan zombie, rawa slime, dan gunung berapi naga. Border layar, aura, dan kabut memakai warna bos tersebut.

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
