from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.models.level import Level
from app.models.player import Player
from app.core.security import hash_password

DEMO_USERNAME = "demo"
DEMO_PASSWORD = "demo1234"


def seed_if_empty():
    db: Session = SessionLocal()
    try:
        levels = (
            ("hutan-01", "Hutan Tua"),
            ("hutan-02", "Rawa Bayang"),
            ("hutan-03", "Guha Raja"),
        )
        for code, name in levels:
            if db.query(Level).filter(Level.code == code).first() is None:
                db.add(Level(code=code, name=name, is_published=True))
        if db.query(Player).filter(Player.username == DEMO_USERNAME).first() is None:
            db.add(
                Player(
                    username=DEMO_USERNAME,
                    password_hash=hash_password(DEMO_PASSWORD),
                    is_active=True,
                )
            )
        db.commit()
    finally:
        db.close()


if __name__ == "__main__":
    seed_if_empty()
    print("Seed selesai.")
