# 2. Activity Diagram

Alur lengkap dari Menu sampai TAMAT/result, termasuk percabangan online, tumbang-bangkit, dan akhir putaran bos. Setiap keputusan punya cabang keluar, lalu alur kembali ke gameplay atau ke awal lagi. Tidak ada cabang yang berhenti tanpa keterangan.

```mermaid
flowchart TD
  START([Mulai]) --> MENU[Menu]
  MENU --> LOGIN{Sudah login di perangkat?}
  LOGIN -- Tidak --> DAFTAR[Login / Daftar<br/>localStorage pb_token dan pb_username]
  DAFTAR --> MODE{Pilih mode}
  LOGIN -- Ya --> MODE
  MODE -- Main Solo --> SOLO[Game stage 1 / levelCode]
  MODE -- Buat Room --> BUAT[Host buat room 6 karakter]
  MODE -- Gabung Room --> GABUNG[Guest buka /ludo?room=CODE]

  BUAT --> TUNGGU{Pemain >= 2?}
  GABUNG --> TUNGGU
  TUNGGU -- Belum --> TUNGGU
  TUNGGU -- Ya --> AUTOSTART[Auto-start 3 detik<br/>host publish start stage]

  SOLO --> SETUP[setupPhysics + HUD + quest + musuh/bos]
  AUTOSTART --> SETUP
  SETUP --> INPUT{Jenis input perangkat}
  INPUT -- Ponsel landscape --> TOUCH[Joystick + tombol ATK/JMP/DGE/PAR/HP+]
  INPUT -- Laptop --> KEY[WASD / panah / J K F E]
  TOUCH --> LOOP[Gameplay: lari, lompat, kumpulkan koin, serang]
  KEY --> LOOP

  LOOP --> HP{HP pemain = 0?}
  HP -->|"Online dan masih ada bangkit"| TUMBANG[TUMBANG<br/>badan mati, panel muncul]
  TUMBANG --> BANGKIT{Bangkit dalam 3 detik<br/>atau R / klik?}
  BANGKIT -- Ya --> REVIVE[Bangkit dekat kawan hidup<br/>atau checkpoint]
  REVIVE --> LOOP
  TUMBANG -- Habis bangkit --> NONTON[Spectator: tunggu kawan selesai stage]
  NONTON --> BONUS{Kawan maju stage?}
  BONUS -- Ya --> REVIVE

  HP -->|"Solo atau semua pemain tumbang"| GAMEOVER[finish gameOver]

  LOOP --> HAZARD{Musuh masuk lava?}
  HAZARD -- Minion --> MATI[Minion mati permanen]
  HAZARD -- Bos --> KEMBALI[Bos kembali ke arena terdekat]
  MATI --> LOOP
  KEMBALI --> LOOP

  LOOP --> QUEST{Misi terpenuhi?<br/>koin + musuh + bos}
  QUEST -- Belum --> LOOP
  QUEST -- Ya --> CEKTAMAT{stage mod 15 = 0?}

  CEKTAMAT -- Ya --> TAMAT[victory = true<br/>kirim flag ke room]
  TAMAT --> RESULT[Result: TAMAT!]
  RESULT --> MENU2[Menu / awal lagi]

  CEKTAMAT -- Tidak --> COMPLETE[completeLevel<br/>host setStage(next)]
  COMPLETE --> NEXT[Game stage berikutnya<br/>revives dan nyawa di-reset]
  NEXT --> LOOP

  GAMEOVER --> RES2[Result: LEVEL GAGAL]
  RES2 --> REJOINKAH{room code?}
  REJOINKAH -- Ya --> MASUKROOM[MASUK ROOM<br/>Menu auto-join]
  REJOINKAH -- Tidak --> MENU
  MASUKROOM --> SETUP
  MENU2 --> MENU

  classDef proc fill:#22344f,stroke:#7ff0ff,color:#eaf7ff;
  classDef decision fill:#3a2a4d,stroke:#d6b3ff,color:#fff;
  classDef endnode fill:#1f3b2b,stroke:#5ee08a,color:#eaffef;
  class MENU,SETUP,INPUT,TOUCH,KEY,LOOP,TUMBANG,REVIVE,NONTON,TAMAT,RESULT,COMPLETE,NEXT,MASUKROOM,DAFTAR,AUTOSTART,BUAT,GABUNG,MATI,KEMBALI,GAMEOVER,RES2,MENU2 proc;
  class LOGIN,MODE,TUNGGU,HP,BANGKIT,BONUS,HAZARD,QUEST,CEKTAMAT,REJOINKAH decision;
  class START endnode;
```

Ringkasan aturan:

- Bangkit: maksimal **2× per stage**, otomatis setelah ~3 detik atau langsung dengan `R` / klik panel.
- Jika habis, pemain menjadi penonton dan otomatis bangkit dengan nyawa penuh + 2 bangkit baru saat kawan menyelesaikan stage.
- Bos yang masuk lava/tidak sengaja keluar arena tidak menghilang; ia dikembalikan ke daratan terdekat sehingga misi tetap bisa diselesaikan.
