import socket

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.api.deps import get_db_session
from app.api.routes import auth, levels, leaderboard, rooms, runs
from app.core.config import settings, get_cors_origins
from app.core.database import Base, engine
from app.core.security import hash_password
from app.models import Player, Level, RoomRecord, Run  # noqa: F401  ensure models registered

app = FastAPI(title="Papibros Backend MVP", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=get_cors_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(levels.router)
app.include_router(runs.router)
app.include_router(leaderboard.router)
app.include_router(rooms.router)


@app.on_event("startup")
def on_startup():
    Base.metadata.create_all(bind=engine)
    _seed_levels()


def _seed_levels():
    db = get_db_session()
    try:
        from app.models.level import Level
        from app.models.player import Player

        levels = (
            ("hutan-01", "Hutan Tua"),
            ("hutan-02", "Rawa Bayang"),
            ("hutan-03", "Guha Raja"),
        )
        for code, name in levels:
            if db.query(Level).filter(Level.code == code).first() is None:
                db.add(Level(code=code, name=name, is_published=True))
        if db.query(Player).filter(Player.username == "demo").first() is None:
            db.add(
                Player(
                    username="demo",
                    password_hash=hash_password("demo1234"),
                    is_active=True,
                )
            )
        db.commit()
    finally:
        db.close()


@app.get("/health")
def health():
    try:
        db = get_db_session()
        db.execute(text("SELECT 1"))
        db.close()
        return {"status": "ok", "db": "ok"}
    except Exception as exc:  # noqa: BLE001
        return {"status": "degraded", "db": "error", "detail": str(exc)}


def _lan_ipv4() -> str:
    try:
        host = socket.gethostbyname(socket.gethostname())
        if host != "127.0.0.1":
            return host
    except OSError:
        pass
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("8.8.8.8", 80))
            return s.getsockname()[0]
    except OSError:
        return "127.0.0.1"


@app.get("/network-info")
def network_info():
    return {"host": settings.PUBLIC_HOST or _lan_ipv4()}
