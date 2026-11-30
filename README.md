# Papibros MVP

FastAPI backend + Phaser frontend.

- Main online lintas jaringan: `docs/PANDUAN_MULTIPLAYER.md`
- Deploy production: Vercel (frontend) + Render (API/WS) + Supabase (Postgres)

## Setup database (MySQL lokal)

```sql
CREATE DATABASE db_papibros CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

## Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate        # Windows
pip install -r requirements.txt
copy .env.example .env        # lalu isi JWT_SECRET
uvicorn app.main:app --reload --port 8000
```

- Health: http://localhost:8000/health
- Swagger: http://localhost:8000/docs

## Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at http://localhost:5173.

## Demo account

- Username: `demo`
- Password: `demo1234`

## Endpoints

- `POST /auth/register`
- `POST /auth/login`
- `GET /levels`
- `POST /runs`
- `POST /runs/{run_id}/finish`
- `GET /leaderboard/{level_code}`
- `POST /rooms`
- `GET /rooms/{code}`
- `WS /ws/rooms/{code}`
- `GET /health`

## Production env

Jangan commit file `.env`. Isi nilai asli hanya di dashboard Render/Vercel.
Contoh variabel ada di `backend/.env.example` dan `frontend/.env.example`.
Skema Supabase ada di `database/schema.sql`, konfigurasi deploy di `render.yaml` dan `frontend/vercel.json`.
