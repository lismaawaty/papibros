from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.level import Level
from app.models.player import Player
from app.schemas.level import LevelOut
from app.utils.auth import get_current_player

router = APIRouter()


@router.get("/levels", response_model=List[LevelOut])
def list_levels(
    db: Session = Depends(get_db),
    current_player: Player = Depends(get_current_player),
):
    levels = db.query(Level).filter(Level.is_published == True).all()  # noqa: E712
    return levels
