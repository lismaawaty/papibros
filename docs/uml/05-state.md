# 5. State Machine Diagram

Empat mesin state utama: Player, Boss, Room, dan Run/Stage.

## 5.1 Player

```mermaid
stateDiagram-v2
  direction LR
  [*] --> Alive
  Alive --> Downed : HP = 0 DAN online DAN sisa bangkit > 0
  Alive --> Havoc : HP = 0 DAN solo / semua mati
  Downed --> Alive : auto 3 detik / R / klik panel / ketuk tombol sentuh
  Downed --> Spectator : sisa bangkit = 0
  Spectator --> Alive : kawan selesai stage -> bonus nyawa + 2 bangkit
  Spectator --> Havoc : semua pemain tumbang
  Alive --> Result : quest selesai / finish()
  Havoc --> Result : submit skor
  Result --> [*]
```

## 5.2 Boss

```mermaid
stateDiagram-v2
  direction LR
  [*] --> Idle
  Idle --> Phase1 : spawn, HP penuh
  Phase1 --> Phase2 : HP <= 66% (MENGAMUK)
  Phase2 --> Phase3 : HP <= 33% (MENYERANG TANPA HENTI)
  Phase1 --> Recover : masuk lava / keluar arena
  Phase2 --> Recover : masuk lava / keluar arena
  Phase3 --> Recover : masuk lava / keluar arena
  Recover --> Phase1 : kembali ke daratan terdekat
  Phase3 --> Dead : HP = 0
  Dead --> Cutscene : onBossDefeated()
  Cutscene --> QuestBossDown : quest.bossDown = true
  QuestBossDown --> [*]
```

Skill yang dipercepat pada Phase2/Phase3:

- Zombie: heal 1 bar tiap **4000 ms → 3000 ms → 2200 ms**.
- Skeleton: sword slash `1550 / skillScale`.
- Goblin/slime: shockwave `shockEvery[phase] / skillScale`.
- Slime: jumlah minion saat terkena `1 → 2 → 3`.
- Naga: napas mematikan `2600/3400 / skillScale`, titik lemah di belakang leher tetap berlaku.

## 5.3 Room (MQTT)

```mermaid
stateDiagram-v2
  direction LR
  [*] --> Waiting
  Waiting --> Starting : 2 pemain terhubung
  Starting --> Playing : auto-start 3 detik / host publish start
  Playing --> Playing : state {x,y,stage,alive,enemies,hits}
  Playing --> Closed : finish() / closeRoom()
  Closed --> Waiting : join ulang via /ludo?room=CODE
  Closed --> [*]
```

## 5.4 Run / Stage

```mermaid
stateDiagram-v2
  direction LR
  [*] --> Stage1
  Stage1 --> Stage2 : completeLevel()
  Stage2 --> Stage3 : completeLevel()
  Stage3 --> Stage4 : boss raja-raja bergilir tiap 3 stage
  Stage4 --> Stage15 : putaran 1..5
  Stage15 --> Tamat : completeLevel() DAN stage mod 15 = 0
  Tamat --> Menu : Result TAMAT -> KE MENU
  Menu --> [*]
```

Penjelasan singkat: stage 3, 6, 9, 12, 15 adalah stage bos (Goblin, Skeleton, Zombie, Slime, Naga). Stage 15 memiliki 10 minion dengan semua jenis dan jumlah dua kali lipat dari jumlah dasar.
