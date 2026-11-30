from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.models.level import Level
from app.models.player import Player
from app.models.run import Run
from app.schemas.leaderboard import LeaderboardEntry
from app.utils.auth import get_current_player

router = APIRouter()


@router.get("/leaderboard/{level_code}", response_model=List[LeaderboardEntry])
def leaderboard(
    level_code: str,
    db: Session = Depends(get_db),
    current_player: Player = Depends(get_current_player),
):
    level = db.query(Level).filter(Level.code == level_code).first()
    if not level:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Level tidak ditemukan"
        )

    rows = (
        db.query(Run, Player)
        .join(Player, Run.player_id == Player.id)
        .filter(
            Run.level_id == level.id,
            Run.status == "finished",
            Run.score.isnot(None),
        )
        .order_by(Run.score.desc(), Run.time_ms.asc())
        .limit(10)
        .all()
    )

    result = []
    for idx, (run, player) in enumerate(rows, start=1):
        result.append(
            LeaderboardEntry(
                rank=idx,
                username=player.username,
                time_ms=run.time_ms,
                coins=run.coins,
                score=run.score,
                finished_at=run.finished_at.isoformat() if run.finished_at else None,
            )
        )
    return result
