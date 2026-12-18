# 1. Use Case Diagram

Pada file `01-use-case.drawio`, aktor memakai **shape UML Actor bawaan draw.io** (`shape=umlActor`), bukan elips generik. Versi Mermaid di bawah memakai lingkaran karena Mermaid tidak memiliki simbol actor native.

Aktor utama adalah **Pemain**. Khusus mode online, Pemain berperan sebagai **Host Room** atau **Guest Room**. Aktor eksternal: broker MQTT, Vercel Leaderboard API, dan penyimpanan skor.

```mermaid
flowchart LR
  subgraph Aktor
    P((Pemain))
    H((Host Room))
    G((Guest Room))
    HP((Pemain Ponsel - Sentuh))
  end

  subgraph Sistem_Papibros["Sistem Papibros"]
    UC01([Login / Daftar per Perangkat])
    UC02([Main Solo])
    UC03([Buat Room Online])
    UC04([Gabung Room via Kode / URL])
    UC05([Jalani Stage])
    UC06([Kumpulkan Koin dan Potion])
    UC07([Lawan Musuh dan Bos])
    UC08([Selesaikan Misi])
    UC09([Maju Stage / Putaran Bos])
    UC10([Tumbang dan Bangkit 2x per Stage])
    UC11([Bangkit Bonus saat Kawan Maju Stage])
    UC12([Rejoin Room])
    UC13([Lihat Leaderboard])
    UC14([Kirim Skor])
    UC15([TAMAT lalu ke Menu])
    UC16([Sinkron Stage dan Musuh - Host])
    UC17([Kirim Serangan ke Host - Guest])
    UC18([Kontrol Joystick Landscape])
  end

  subgraph Eksternal
    MQTT((Broker MQTT EMQX))
    API((Vercel Leaderboard API))
    DB[(Supabase / GitHub JSON)]
  end

  H -.->|is a| P
  G -.->|is a| P
  HP -.->|is a| G

  P --> UC01
  P --> UC02
  P --> UC05
  P --> UC13

  H --> UC03
  H --> UC09
  H --> UC16

  G --> UC04
  G --> UC12
  G --> UC17
  HP --> UC18

  UC02 -->|include| UC05
  UC05 -->|include| UC06
  UC05 -->|include| UC07
  UC05 -->|include| UC08
  UC08 -->|include| UC09
  UC09 -->|include| UC16
  UC07 -->|include| UC17
  UC18 -->|include| UC05
  UC05 -->|extend: HP habis| UC10
  UC10 -->|extend: kawan naik stage| UC11
  UC04 -->|extend| UC12
  UC08 -->|extend: stage kelipatan 15| UC15

  UC15 -->|include| UC14
  UC10 -->|include| UC14

  UC13 --> API
  UC14 --> API
  API --> DB

  UC03 --> MQTT
  UC04 --> MQTT
  UC12 --> MQTT
  UC16 --> MQTT
  UC17 --> MQTT

  classDef actor fill:#1f3350,stroke:#7ff0ff,color:#e8f6ff;
  classDef use fill:#2b2140,stroke:#c9a8ff,color:#fff;
  classDef ext fill:#12332a,stroke:#5ee08a,color:#eaffef;
  class P,H,G,HP actor;
  class UC01,UC02,UC03,UC04,UC05,UC06,UC07,UC08,UC09,UC10,UC11,UC12,UC13,UC14,UC15,UC16,UC17,UC18 use;
  class MQTT,API,DB ext;
```

Catatan penting:

- **UC10/UC11** adalah perilaku utama room: pemain tidak keluar room saat mati; ia bangkit maksimal 2× per stage dan mendapat bangkit tambahan saat kawan menyelesaikan stage.
- **UC16/UC17** menjelaskan kenapa musuh di room sama dengan host: host mengirim snapshot musuh, guest mengirim hit untuk diterapkan host.
- **UC15** terjadi setelah 15 stage (lima raja), lalu pengguna kembali ke Menu, bukan masuk ke single-player.
