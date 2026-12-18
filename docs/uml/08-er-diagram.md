# 8. ER Diagram — Supabase

Schema diambil dari `database/schema.sql` dan tabel yang dibuat otomatis oleh `frontend/api/leaderboard.js`. Backend memakai role Postgres dan melewati RLS; frontend tidak pernah terhubung langsung ke Supabase.

```mermaid
erDiagram
  PLAYERS ||--o{ RUNS : "id -> player_id"
  LEVELS ||--o{ RUNS : "id -> level_id"
  PLAYERS |o..o{ ROOMS : "username -> host_username (logis, tanpa FK)"
  LEADERBOARD

  PLAYERS {
    int id PK
    varchar username UK
    varchar email UK
    varchar password_hash
    timestamptz created_at
    boolean is_active
  }

  LEVELS {
    int id PK
    varchar code UK
    varchar name
    boolean is_published
    timestamptz created_at
  }

  RUNS {
    int id PK
    int player_id FK
    int level_id FK
    varchar status
    timestamptz started_at
    timestamptz finished_at
    int time_ms
    int coins
    int score
    boolean validated
  }

  ROOMS {
    varchar code PK
    varchar host_username
    int stage
    varchar status
    timestamptz created_at
    timestamptz updated_at
  }

  LEADERBOARD {
    int id PK
    varchar name
    int stage
    int score
    int coins
    int time_ms
    timestamptz created_at
  }
```

Catatan:

- **`players` → `runs`**: satu pemain punya banyak run. FK nyata: `runs.player_id → players.id`.
- **`levels` → `runs`**: satu level dipakai banyak run. FK nyata: `runs.level_id → levels.id`.
- **`players` → `rooms`**: hanya relasi logis lewat `rooms.host_username = players.username`. Tidak ada foreign key di schema, dan RLS aktif di keempat tabel dari `schema.sql`.
- **`leaderboard`** berdiri sendiri. Tabel ini dibuat dengan `create table if not exists` oleh Vercel Function saat leaderboard dipanggil. Datanya denormalisasi (`name`, bukan `player_id`) supaya tetap bisa dipakai saat Supabase belum terkonfigurasi, dengan fallback JSON GitHub.
- Index yang dibuat: `ix_runs_player_id` dan `ix_runs_level_id`.
- Data awal: tiga level `hutan-01`, `hutan-02`, `hutan-03` dengan `is_published = true`.

File `08-er-diagram.drawio` berisi versi yang bisa diedit di draw.io.
