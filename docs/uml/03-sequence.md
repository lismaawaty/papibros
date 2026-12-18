# 3. Sequence Diagram — Room Online

Interaksi antara Host (Device A), Guest (Device B), broker MQTT publik, dan Vercel Leaderboard API.

```mermaid
sequenceDiagram
  autonumber
  participant A as Host / Device A
  participant B as Guest / Device B
  participant M as Broker MQTT
  participant V as Vercel /api/leaderboard
  participant S as Supabase / GitHub JSON

  Note over A,B: Lintas platform - A laptop (keyboard), B ponsel landscape (joystick + tombol sentuh). Kedua perangkat login lokal (pb_token, pb_username)

  A->>M: connect + subscribe state/+ dan start
  B->>M: connect via /ludo?room=CODE + subscribe
  A->>M: publish state {name, joinedAt, stage}
  B->>M: publish state {name, joinedAt, stage}
  M-->>B: snapshot: 2 pemain, status "starting"
  M-->>A: snapshot: 2 pemain, status "starting"

  Note over A,M: Auto-start setelah 3 detik (host)
  A->>M: publish start {stage:1, at, retain}
  M-->>B: start + status "playing"
  B->>B: Menu.enterGame(stage=1)
  A->>A: Game.create(stage=1)

  loop tiap 80 ms (state) / 1 s (publish)
    A->>M: state {x, y, stage, alive, enemies[]}
    B->>M: state {x, y, stage, alive, enemies:[]}
    M-->>B: snapshot(host.enemies)
    B->>B: applyEnemyState(): x/y/HP/alive mengikuti host
  end

  Note over B: Guest menyerang bos/proxy musuh
  B->>B: attack() -> isRemoteEnemy(e)
  B->>M: state {hits:[{id, amount, source}]}
  M-->>A: snapshot(guest.hits)
  A->>A: applyEnemyHits(): boss.hurt() / minion.stomp()
  A->>M: state {enemies[] dengan HP baru}
  M-->>B: snapshot -> HP tersinkron

  Note over A: Host kehabisan nyawa
  A->>A: downPlayer() (revives = 0)
  A->>M: state {alive:false}
  M-->>B: snapshot: host TUMBANG
  B->>B: render label "HOST · TUMBANG"

  Note over B: Guest menyelesaikan misi dan maju stage
  B->>M: room.setStage(next)
  M-->>A: snapshot.stage = next
  A->>A: scene.start(Game, stage=next)
  A->>A: init(): revives=2, lives=max, victory=false
  M-->>B: scene.start(Game, stage=next)

  Note over B: Guest kalah / finish()
  B->>V: submitScore(stage, score, coins, time_ms)
  V->>S: tulis skor (Supabase, fallback GitHub JSON)
  S-->>V: OK
  V-->>B: result server
  B->>M: close room

  Note over B: Result -> MASUK ROOM
  B->>B: scene.start(Menu, {room:CODE})
  B->>M: joinInvite(CODE) + subscribe
  M-->>B: snapshot.status = "playing", stage = next
  B->>B: enterGame(next) tanpa PC host
```

Catatan:

- Topik `start` tidak dijadikan satu-satunya sumber stage karena broker publik tidak selalu mengantar retained message. Stage diambil dari **stage terbesar yang pernah dilaporkan pemain mana pun** (`highestStage`).
- Guest tidak mensimulasikan AI musuh setelah menerima snapshot; posisi, HP, dan kematian mengikuti host. Serangan guest dikirim sebagai `hits` agar host yang menerapkan damage.
