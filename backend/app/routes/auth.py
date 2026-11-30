from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.player import Player
from app.schemas.auth import PlayerLogin, PlayerOut, PlayerRegister, Token
from app.security import create_access_token
from app.utils.auth import get_password_hash, verify_password

router = APIRouter()


@router.post("/register", response_model=PlayerOut, status_code=201)
def register(payload: PlayerRegister, db: Session = Depends(get_db)):
    if db.query(Player).filter(Player.username == payload.username).first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Username sudah terdaftar"
        )
    player = Player(
        id=__import__("uuid").uuid4().hex,
        username=payload.username,
        password_hash=get_password_hash(payload.password),
    )
    db.add(player)
    db.commit()
    db.refresh(player)
    return player


@router.post("/login", response_model=Token)
def login(payload: PlayerLogin, db: Session = Depends(get_db)):
    player = db.query(Player).filter(Player.username == payload.username).first()
    if not player or not verify_password(payload.password, player.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Username atau password salah",
            headers={"WWW-Authenticate": "Bearer"},
        )
    token = create_access_token({"sub": player.id})
    return {"access_token": token, "token_type": "bearer"}
