from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.level import Level
from app.models.player import Player
from app.models.run import Run
from app.schemas.run import RunFinish, RunFinishOut, RunStart, RunStartOut
from app.utils.auth import get_current_player

router = APIRouter()


@router.post("/runs", response_model=RunStartOut)
def start_run(
    payload: RunStart,
    db: Session = Depends(get_db),
    current_player: Player = Depends(get_current_player),
):
    level = db.query(Level).filter(Level.id == payload.level_id).first()
    if not level or not level.is_published:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Level tidak ditemukan"
        )

    # Selesaikan run aktif sebelumnya jika ada (hindari run ganda aktif)
    db.query(Run).filter(
        Run.player_id == current_player.id,
        Run.status == "active",
    ).update({Run.status: "abandoned"})
    db.commit()

    import uuid

    run = Run(
        id=uuid.uuid4().hex,
        player_id=current_player.id,
        level_id=level.id,
        status="active",
        seed=uuid.uuid4().hex[:12],
    )
    db.add(run)
    db.commit()
    db.refresh(run)
    return run


@router.post("/runs/{run_id}/finish", response_model=RunFinishOut)
def finish_run(
    run_id: str,
    payload: RunFinish,
    db: Session = Depends(get_db),
    current_player: Player = Depends(get_current_player),
):
    run = (
        db.query(Run)
        .filter(Run.id == run_id, Run.player_id == current_player.id)
        .first()
    )
    if not run:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Run tidak ditemukan"
        )
    if run.status != "active":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Run sudah selesai atau tidak aktif",
        )

    # Validasi server: hitung ulang score sederhana (coin + waktu bonus)
    score_server = payload.coins * 10 + max(0, 60000 - payload.time_ms) // 100
    if score_server < 0:
        score_server = 0

    run.status = "finished"
    run.finished_at = datetime.now(timezone.utc)
    run.time_ms = payload.time_ms
    run.coins = payload.coins
    run.score = score_server
    db.commit()
    db.refresh(run)

    level = db.query(Level).filter(Level.id == run.level_id).first()
    return RunFinishOut(
        id=run.id,
        level_id=run.level_id,
        level_code=level.code if level else "",
        time_ms=run.time_ms,
        coins=run.coins,
        score=run.score,
        status=run.status,
        finished_at=run.finished_at.isoformat() if run.finished_at else None,
    )
