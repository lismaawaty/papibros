# Papibros Backend

FastAPI + SQLAlchemy + MySQL (XAMPP).

## Cara run

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate        # Windows
pip install -r requirements.txt
copy .env.example .env        # lalu isi JWT_SECRET
uvicorn app.main:app --reload --port 8000
```

- Health check: http://localhost:8000/health
- Swagger: http://localhost:8000/docs

## Database

XAMPP MySQL harus jalan, lalu buat database:

```sql
CREATE DATABASE db_papibros CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Tabel dibuat otomatis saat startup. Level `hutan-01` dan akun demo `demo/demo1234` ikut ter-seed.
