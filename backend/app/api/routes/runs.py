import random
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_db
from app.models.level import Level
from app.models.player import Player
from app.models.run import Run
from app.schemas import RunCreate, RunFinish

router = APIRouter(prefix="/runs", tags=["runs"])


@router.post("")
def create_run(
    payload: RunCreate,
    db: Session = Depends(get_db),
    current_user: Player = Depends(get_current_user),
):
    level = db.query(Level).filter(Level.code == payload.level_code).first()
    if not level:
        raise HTTPException(status_code=404, detail="Level tidak ditemukan")
    if not level.is_published:
        raise HTTPException(status_code=400, detail="Level belum diterbitkan")

    seed = random.randint(100000, 999999)
    run = Run(
        player_id=current_user.id,
        level_id=level.id,
        status="active",
        coins=0,
        score=0,
    )
    db.add(run)
    db.commit()
    db.refresh(run)
    return {
        "run_id": run.id,
        "level_id": run.level_id,
        "level_code": level.code,
        "status": run.status,
        "started_at": run.started_at.isoformat() if run.started_at else None,
        "seed": seed,
    }


@router.post("/{run_id}/finish")
def finish_run(
    run_id: int,
    payload: RunFinish,
    db: Session = Depends(get_db),
    current_user: Player = Depends(get_current_user),
):
    run = (
        db.query(Run)
        .filter(Run.id == run_id, Run.player_id == current_user.id)
        .first()
    )
    if not run:
        raise HTTPException(status_code=404, detail="Run tidak ditemukan")
    if run.status != "active":
        raise HTTPException(status_code=400, detail="Run sudah selesai")

    run.status = "finished"
    run.finished_at = datetime.now(timezone.utc)
    run.time_ms = payload.time_ms
    run.coins = payload.coins
    run.score = payload.score
    run.validated = True
    db.commit()
    db.refresh(run)
    return {
        "run_id": run.id,
        "status": run.status,
        "time_ms": run.time_ms,
        "coins": run.coins,
        "score": run.score,
        "validated": run.validated,
    }
