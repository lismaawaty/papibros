import json
import os
import re
import time
import urllib.error
import urllib.parse
import urllib.request

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_db
from app.core.config import settings
from app.core.security import create_access_token, hash_password, verify_password
from app.models.player import Player
from app.schemas import GoogleIn, LoginIn, RegisterIn

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(payload: RegisterIn, db: Session = Depends(get_db)):
    if db.query(Player).filter(Player.username == payload.username).first():
        raise HTTPException(status_code=400, detail="Username sudah digunakan")
    if payload.email and db.query(Player).filter(Player.email == payload.email).first():
        raise HTTPException(status_code=400, detail="Email sudah digunakan")

    player = Player(
        username=payload.username,
        email=payload.email,
        password_hash=hash_password(payload.password),
    )
    db.add(player)
    db.commit()
    db.refresh(player)
    return {
        "id": player.id,
        "username": player.username,
        "email": player.email,
        "is_active": player.is_active,
    }


@router.post("/login")
def login(payload: LoginIn, db: Session = Depends(get_db)):
    player = db.query(Player).filter(Player.username == payload.username).first()
    if not player or not verify_password(payload.password, player.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Username atau password salah",
        )
    if not player.is_active:
        raise HTTPException(status_code=403, detail="Akun tidak aktif")

    access_token = create_access_token(data={"sub": player.username})
    return {"access_token": access_token, "token_type": "bearer"}


@router.post("/google")
def google_login(payload: GoogleIn, db: Session = Depends(get_db)):
    if not settings.GOOGLE_CLIENT_ID:
        raise HTTPException(status_code=503, detail="GOOGLE_CLIENT_ID belum dikonfigurasi")

    url = "https://oauth2.googleapis.com/tokeninfo?id_token=" + urllib.parse.quote(payload.id_token)
    try:
        with urllib.request.urlopen(url, timeout=10) as resp:
            info = json.loads(resp.read().decode("utf-8"))
    except (urllib.error.URLError, ValueError, OSError):
        raise HTTPException(status_code=401, detail="Token Google tidak valid")
    if not isinstance(info, dict):
        raise HTTPException(status_code=401, detail="Token Google tidak valid")

    if info.get("aud") != settings.GOOGLE_CLIENT_ID:
        raise HTTPException(status_code=401, detail="Audiens token Google tidak cocok")
    try:
        is_expired = int(info.get("exp", 0)) <= time.time()
    except (TypeError, ValueError):
        is_expired = True
    if is_expired:
        raise HTTPException(status_code=401, detail="Token Google sudah kadaluarsa")

    email = str(info.get("email") or "").strip().lower()
    if not email:
        raise HTTPException(status_code=400, detail="Email Google tidak ditemukan")
    name = str(info.get("name") or "")
    sub = str(info.get("sub") or "")

    player = db.query(Player).filter(Player.email == email).first()
    if not player:
        # Google account has no password; use a random hash nobody can type.
        local = email.split("@")[0]
        base = re.sub(r"[^a-zA-Z0-9_.-]", "", local or name or sub)[:40] or "google"
        username = base
        suffix = 1
        while db.query(Player).filter(Player.username == username).first():
            suffix += 1
            username = f"{base}{suffix}"[:50]
        player = Player(
            username=username,
            email=email,
            password_hash=hash_password(os.urandom(24).hex()),
            is_active=True,
        )
        db.add(player)
        db.commit()
        db.refresh(player)

    return {
        "access_token": create_access_token(data={"sub": player.username}),
        "token_type": "bearer",
        "username": player.username,
    }
