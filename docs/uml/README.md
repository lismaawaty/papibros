# UML Papibros

Dokumentasi UML lengkap untuk Papibros, dipisah dari panduan pangguna di `docs/`.
Sumber diagram memakai **Mermaid**, sehingga bisa dibaca langsung di GitHub, VS Code (Markdown Preview Mermaid), atau dirender dengan `mermaid-cli`.

Diagram:

1. [Use Case](01-use-case.md) — aktor, fitur pemain/host/guest, dan layanan eksternal.
2. [Activity](02-activity.md) — alur Menu → login → room/game → tumbang/bangkit → misi → TAMAT/result.
3. [Sequence](03-sequence.md) — interaksi Host, Guest, broker MQTT, dan Vercel API.
4. [Class](04-class.md) — scene, entity, sistem, dan hubungannya.
5. [State Machine](05-state.md) — state Player, Boss, Room, dan Run/Stage.
6. [Component](06-component.md) — komponen frontend, Vercel, MQTT, dan penyimpanan skor.
7. [Deployment](07-deployment.md) — perangkat, jaringan, Vercel edge, serverless, MQTT, dan storage.
8. [ER Diagram](08-er-diagram.md) — schema Supabase: `players`, `levels`, `runs`, `rooms`, dan `leaderboard`.

Catatan:

- Use Case, Activity, Component, dan Deployment direpresentasikan dengan Mermaid `flowchart` karena GitHub belum merender diagram Use Case/Deployment PlantUML secara native. Class, Sequence, dan State Machine memakai diagram Mermaid native.
- Diagram menggambarkan keadaan kode pada commit `cbba104` (sinkron musuh room, bos mengamuk, minion naga ×2, TAMAT → Menu).
- Nama variabel lingkungan saja yang ditulis (`DATABASE_URL`, `GITHUB_TOKEN`, `VITE_MQTT_URL`); nilainya tidak pernah disimpan di dokumentasi ini.

Cara render ke PNG/SVG (opsional):

```bash
npm install -g @mermaid-js/mermaid-cli
mmdc -i 03-sequence.md -o 03-sequence.svg
```

## Versi draw.io

Setiap diagram juga tersedia sebagai file draw.io yang bisa diedit langsung:

- `01-use-case.drawio`
- `02-activity.drawio`
- `03-sequence.drawio`
- `04-class.drawio`
- `05-state.drawio`
- `06-component.drawio`
- `07-deployment.drawio`
- `08-er-diagram.drawio`
- `Papibros-UML-Lengkap.drawio` — semua diagram dalam satu file bertab.

File draw.io dihasilkan dari `tools/generate_drawio.mjs`. Jalankan ulang setelah mengubah diagram:

```bash
node tools/generate_drawio.mjs
```

Revisi terakhir memasukkan kontrol joystick landscape, tombol sentuh, HUD tanpa tombol kanan bawah, dan room lintas platform (laptop + ponsel).

## Log kontribusi per sesi

`SESSION_LOG.md` mencatat setiap sesi kerja. Jalankan dari root repo:

```powershell
tools\session_contribution.bat "Ringkasan sesi"
```

Script ini:

1. Menambah baris ke `docs/uml/SESSION_LOG.md`.
2. Menyalin seluruh folder UML ke `D:\papibros\uml`.
3. Commit + push hanya ke `lismaawaty/papibros` dengan author `lismaawaty`.

Tidak ada akun GitHub lain yang dipakai. Script tidak lagi menyentuh repo atau kredensial selain `lismaawaty`.


