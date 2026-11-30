from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from app.api.deps import get_current_user, get_db
from app.models.level import Level
from app.models.run import Run

router = APIRouter(prefix="/leaderboard", tags=["leaderboard"])


@router.get("/{level_code}")
def leaderboard(
    level_code: str,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    level = db.query(Level).filter(Level.code == level_code).first()
    if not level:
        raise HTTPException(status_code=404, detail="Level tidak ditemukan")

    runs = (
        db.query(Run)
        .options(joinedload(Run.player))
        .filter(
            Run.level_id == level.id,
            Run.validated == True,  # noqa: E712
        )
        .order_by(Run.time_ms.asc(), Run.coins.desc(), Run.score.desc())
        .limit(10)
        .all()
    )

    return [
        {
            "rank": idx + 1,
            "run_id": run.id,
            "player_id": run.player_id,
            "username": run.player.username if run.player else None,
            "time_ms": run.time_ms,
            "coins": run.coins,
            "score": run.score,
            "finished_at": run.finished_at.isoformat() if run.finished_at else None,
        }
        for idx, run in enumerate(runs)
    ]
