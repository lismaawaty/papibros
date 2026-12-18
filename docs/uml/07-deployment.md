# 7. Deployment Diagram

Topologi produksi: perangkat pemain, Vercel, broker MQTT publik, dan penyimpanan skor.

```mermaid
flowchart TB
  subgraph Devices["Perangkat Pemain"]
    direction LR
    A["Host - Laptop<br/>Browser + keyboard<br/>localStorage akun"]
    B["Guest - Ponsel landscape<br/>Browser + joystick/tombol sentuh<br/>URL: papibros.vercel.app/ludo?room=CODE"]
  end

  NET["Internet / DNS<br/>HTTPS :443"]
  DOMAIN["papibros.vercel.app<br/>alias produksi"]

  subgraph VercelEdge["Vercel Edge Network"]
    direction LR
    WEB[("Static assets<br/>index.html + overlay orientasi<br/>assets/index-*.js<br/>assets/anim/*.webp")]
    API["Serverless Function<br/>api/leaderboard.js"]
  end

  MQTT["EMQX Public Broker<br/>wss://broker.emqx.io:8084/mqtt<br/>papibros/room/CODE/state/+<br/>papibros/room/CODE/start"]

  subgraph Storage["Penyimpanan Skor"]
    direction LR
    DB[("Supabase<br/>DATABASE_URL")]
    GH[("GitHub repo JSON<br/>GITHUB_TOKEN")]
  end

  CI["GitHub repo<br/>lismaawaty/papibros<br/>main"]
  AUTHOR["Commit author<br/>lismaawaty &lt;lismaawaty@users.noreply.github.com&gt;"]

  AUTHOR --> CI
  A -->|HTTPS| NET
  B -->|HTTPS| NET
  NET --> DOMAIN
  DOMAIN --> WEB
  DOMAIN --> API

  A -.->|WSS MQTT| MQTT
  B -.->|WSS MQTT| MQTT

  API -->|DATABASE_URL| DB
  API -.->|fallback| GH

  CI -->|git push main| VercelEdge
```

Tabel deployment:

| Node | Teknologi | Catatan |
| --- | --- | --- |
| Host / Guest | Browser modern, Phaser 3 WebGL/Canvas | Akun disimpan per perangkat di `localStorage`; tidak perlu server game milik creator. Laptop (keyboard) dan ponsel (joystick) bisa masuk room yang sama. |
| DNS / HTTPS | `papibros.vercel.app` | Invite memakai path `/ludo?room=KODE`, 6 karakter, tanpa `localhost`. |
| Vercel Static | HTML/JS/WebP/PNG | Frontend satu build; animasi 10 WebP sheet ±282 KB total. |
| Vercel Function | Node serverless | `GET/POST /api/leaderboard`. |
| MQTT Broker | `broker.emqx.io:8084` | Room state, start, `enemies[]`, dan `hits[]` Lewat WSS. Broker publik: retained start tidak diandalkan. |
| Supabase / GitHub | Storage eksternal | `DATABASE_URL` bila lengkap; fallback JSON via `GITHUB_TOKEN`. |
| GitHub repo | `main` | Commit harus di-author `lismaawaty <lismaawaty@users.noreply.github.com>` agar Vercel mengizinkan deploy. |

Alur deployment singkat:

1. Patch/commit di repo lokal dengan author `lismaawaty`.
2. `git pull --rebase origin main` lalu `git push origin main`.
3. Deploy produksi: `vercel --prod --yes` dari folder `frontend/`.
4. Verifikasi `https://papibros.vercel.app/ludo?room=KODE` dari dua perangkat.
