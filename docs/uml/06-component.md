# 6. Component Diagram

Komponen perangkat lunak dan tempat eksekusinya.

```mermaid
flowchart LR
  subgraph Browser["Browser di Perangkat Pemain"]
    direction TB
    PH[("Phaser 3 App<br/>main.js")]
    BOOT[Boot.js<br/>50 animasi dan 10 WebP sheet]
    MENU[Menu.js<br/>login, room, invite]
    GAME[Game.js<br/>scene utama]
    RESULT[Result.js<br/>hasil dan leaderboard]
    ENT[Entities<br/>Player.js, Enemy.js, Boss.js]
    SYS[Systems<br/>net.js, api.js, levels.js]
    TOUCH[TouchControls.js<br/>joystick + 5 tombol sentuh]
    UI[UI<br/>HUD.js tanpa tombol kanan bawah]
    ORIENT[index.html<br/>overlay portrait -> landscape]
    LS[("localStorage<br/>pb_local_users, pb_token, pb_username")]
    ASSET[("Assets<br/>anim/*.webp, boss/*.png, tiles")]

    PH --> BOOT
    PH --> MENU
    PH --> GAME
    PH --> RESULT
    GAME --> ENT
    GAME --> UI
    GAME --> SYS
    GAME --> TOUCH
    MENU --> SYS
    RESULT --> SYS
    SYS --> LS
    BOOT --> ASSET
    PH --> ORIENT
  end

  subgraph Vercel["Vercel Production"]
    direction TB
    CDN[("Static CDN<br/>/assets/index-*.js<br/>WebP dan PNG")]
    FN[/"Serverless Function<br/>/api/leaderboard.js"/]
  end

  subgraph External["Layanan Eksternal"]
    direction TB
    MQTT[("EMQX Public Broker<br/>wss://broker.emqx.io:8084/mqtt")]
    SUP[("Supabase<br/>DATABASE_URL")]
    GITHUB[("GitHub repo JSON<br/>GITHUB_TOKEN fallback")]
  end

  MENU -->|HTTPS GET bundle| CDN
  GAME -->|WSS MQTT QoS 0/1| MQTT
  RESULT -->|REST JSON| FN
  FN -->|DATABASE_URL| SUP
  FN -.->| fallback | GITHUB
  MQTT -->|snapshot state dan start| GAME
```

Penjelasan komponen:

| Komponen | Peran |
| --- | --- |
| `Boot.js` | Memuat sprite WebP dan mendaftarkan animasi sebelum Menu tampil. |
| `Menu.js` | Login per perangkat, buat/gabung room, auto-join dari URL invite. |
| `Game.js` | Gameplay, quest, revive, sinkron musuh, peralihan stage, TAMAT. |
| `Result.js` | Layar hasil, submit/lihat skor, tombol MASUK ROOM / KE MENU. |
| `Entities/*` | Player, minion, dan bos dengan animasi & logika skill. |
| `Systems/net.js` | Koneksi MQTT, snapshot room, `enemies[]`, `hits[]`, `highestStage`. |
| `Systems/api.js` | Akun lokal, SHA-256 murni (LAN), klien leaderboard. |
| `Systems/levels.js` | Stage, cycle, layout, tema, dan `nextStage()`. |
| `HUD.js` | Panel nyawa, koin, timer, misi, flash pesan, indikator bangkit. Tombol kanan bawah sudah dihapus. |
| `TouchControls.js` | Joystick kiri + tombol `ATK/JMP/DGE/PAR/HP+`, hanya muncul di perangkat sentuh landscape. |
| `index.html` | `viewport-fit=cover`, `touch-action:none`, overlay “Putar ke landscape”, canvas FIT. |
| `/api/leaderboard.js` | Supabase via `DATABASE_URL`, fallback GitHub JSON via `GITHUB_TOKEN`. |

Catatan: credential hanya disimpan sebagai environment variable Vercel, tidak pernah di dalam source/komponen diagram ini.
