"""Rooms: row di database, socket live hanya di proses yang sedang berjalan."""

import asyncio
import json
import secrets
import string
import uuid
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, HTTPException, WebSocket, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import SessionLocal
from app.core.security import decode_token
from app.models.room import RoomRecord

router = APIRouter(tags=["rooms"])

CODE_ALPHABET = "".join(
    c for c in string.ascii_uppercase + string.digits if c not in "01OI"
)
MAX_PLAYERS = 4


@dataclass
class LiveRoom:
    code: str
    host_username: str
    host_id: str = ""
    stage: int = 1
    status: str = "waiting"
    players: Dict[str, Dict[str, Any]] = field(default_factory=dict)
    sockets: Dict[str, WebSocket] = field(default_factory=dict)
    broadcast_task: Optional[asyncio.Task] = None
    start_task: Optional[asyncio.Task] = None
    dirty: bool = False


ROOMS: Dict[str, LiveRoom] = {}


def _new_code(db: Session) -> str:
    while True:
        code = "".join(secrets.choice(CODE_ALPHABET) for _ in range(6))
        if db.query(RoomRecord).filter(RoomRecord.code == code).first() is None:
            return code


def _record(code: str) -> Optional[Dict[str, Any]]:
    db = SessionLocal()
    try:
        row = db.query(RoomRecord).filter(RoomRecord.code == code).first()
        if row is None:
            return None
        return {
            "code": row.code,
            "host_username": row.host_username,
            "stage": row.stage,
            "status": row.status,
        }
    finally:
        db.close()


def _persist(live: LiveRoom, **fields: Any) -> None:
    db = SessionLocal()
    try:
        row = db.query(RoomRecord).filter(RoomRecord.code == live.code).first()
        if row is None:
            return
        for key, value in fields.items():
            setattr(row, key, value)
        row.updated_at = datetime.now(timezone.utc)
        db.commit()
    except Exception:
        db.rollback()
    finally:
        db.close()


@router.post("/rooms")
def create_room(current_user=Depends(get_current_user)):
    db = SessionLocal()
    try:
        for _ in range(20):
            code = _new_code(db)
            db.add(
                RoomRecord(
                    code=code,
                    host_username=current_user.username,
                    stage=1,
                    status="waiting",
                )
            )
            try:
                db.commit()
            except Exception:
                db.rollback()
                continue
            return {"code": code}
        raise HTTPException(status_code=500, detail="Gagal membuat kode room")
    finally:
        db.close()


@router.get("/rooms/{code}")
def get_room(code: str):
    normalized = code.strip().upper()
    data = _record(normalized)
    if data is None:
        raise HTTPException(status_code=404, detail="Room tidak ditemukan")
    live = ROOMS.get(normalized)
    return {
        "code": normalized,
        "stage": live.stage if live else data["stage"],
        "status": live.status if live else data["status"],
        "count": len(live.players) if live else 0,
        "host": live.host_username if live else data["host_username"],
    }


def _snapshot(live: LiveRoom) -> Dict[str, Any]:
    return {
        "type": "state",
        "host": live.host_id,
        "stage": live.stage,
        "status": live.status,
        "players": [dict(player) for player in live.players.values()],
    }


async def _send_all(live: LiveRoom, message: Dict[str, Any]) -> None:
    dead = []
    for conn_id, socket in list(live.sockets.items()):
        try:
            await socket.send_json(message)
        except Exception:
            dead.append(conn_id)
    for conn_id in dead:
        live.sockets.pop(conn_id, None)
        live.players.pop(conn_id, None)


async def _broadcast_now(live: LiveRoom) -> None:
    if ROOMS.get(live.code) is not live:
        return
    snapshot = _snapshot(live)
    for conn_id, socket in list(live.sockets.items()):
        try:
            await socket.send_json({**snapshot, "you": conn_id})
        except Exception:
            live.sockets.pop(conn_id, None)
            live.players.pop(conn_id, None)


async def _broadcast_later(live: LiveRoom) -> None:
    task = asyncio.current_task()
    try:
        await asyncio.sleep(1 / 15)
        if ROOMS.get(live.code) is live:
            live.dirty = False
            await _broadcast_now(live)
    except asyncio.CancelledError:
        raise
    finally:
        if live.broadcast_task is task:
            live.broadcast_task = None
            if live.dirty and ROOMS.get(live.code) is live:
                _schedule_broadcast(live)


def _schedule_broadcast(live: LiveRoom) -> None:
    live.dirty = True
    if live.broadcast_task is None or live.broadcast_task.done():
        live.broadcast_task = asyncio.create_task(_broadcast_later(live))


async def _start_broadcast(live: LiveRoom) -> None:
    await _send_all(
        live,
        {"type": "start", "stage": live.stage, "host": live.host_id},
    )
    await _broadcast_now(live)


async def _start_now(live: LiveRoom) -> None:
    if live.start_task and not live.start_task.done():
        live.start_task.cancel()
        live.start_task = None
    if len(live.players) < 1:
        return
    live.status = "playing"
    _persist(live, status="playing", stage=live.stage)
    await _start_broadcast(live)


async def _start_after(code: str) -> None:
    try:
        await asyncio.sleep(3)
    except asyncio.CancelledError:
        raise
    live = ROOMS.get(code)
    if not live or live.status != "starting":
        return
    if len(live.players) < 2:
        live.status = "waiting"
        _persist(live, status="waiting")
        await _broadcast_now(live)
        return
    await _start_now(live)


async def _queue_auto_start(live: LiveRoom) -> None:
    if live.status != "waiting" or len(live.players) < 2:
        return
    live.status = "starting"
    _persist(live, status="starting")
    await _broadcast_now(live)
    if live.start_task and not live.start_task.done():
        live.start_task.cancel()
    live.start_task = asyncio.create_task(_start_after(live.code))


def _number(value: Any) -> Optional[float]:
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        return None
    return max(-2000, min(10000, value))


@router.websocket("/ws/rooms/{code}")
async def room_ws(websocket: WebSocket, code: str):
    normalized = code.strip().upper()
    data = _record(normalized)
    if data is None:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    payload = decode_token(websocket.query_params.get("token", ""))
    username = (payload or {}).get("sub")
    if not username:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    live = ROOMS.get(normalized)
    if live is None:
        live = LiveRoom(
            code=normalized,
            host_username=data["host_username"],
            stage=max(1, min(999, data["stage"])),
        )
        ROOMS[normalized] = live
    if len(live.players) >= MAX_PLAYERS:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    await websocket.accept()
    conn_id = uuid.uuid4().hex
    player = {
        "id": conn_id,
        "name": username,
        "x": 120,
        "y": 500,
        "flip": False,
        "stage": live.stage,
        "alive": True,
    }
    live.players[conn_id] = player
    live.sockets[conn_id] = websocket

    if not live.host_id and username == live.host_username:
        live.host_id = conn_id
    if not live.host_id:
        live.host_id = next(iter(live.players), "")
    live.host_username = live.players[live.host_id]["name"]

    _persist(live, host_username=live.host_username)
    _schedule_broadcast(live)
    await _queue_auto_start(live)

    try:
        while True:
            raw = await websocket.receive_text()
            try:
                message = json.loads(raw)
            except (TypeError, ValueError):
                continue
            if not isinstance(message, dict):
                continue

            if message.get("type") == "start":
                if conn_id == live.host_id and live.status != "playing":
                    await _start_now(live)
                continue

            for key in ("x", "y", "flip", "stage", "alive"):
                if key not in message:
                    continue
                value = message[key]
                if key in ("x", "y"):
                    parsed = _number(value)
                    if parsed is not None:
                        player[key] = parsed
                elif key in ("flip", "alive"):
                    if isinstance(value, bool):
                        player[key] = value
                elif key == "stage" and conn_id == live.host_id:
                    if isinstance(value, (int, float)) and not isinstance(value, bool):
                        stage = max(1, min(999, int(value)))
                        if stage != live.stage:
                            live.stage = stage
                            player["stage"] = stage
                            _persist(live, stage=stage)
            _schedule_broadcast(live)
    except Exception:
        pass
    finally:
        live.players.pop(conn_id, None)
        live.sockets.pop(conn_id, None)

        if live.host_id == conn_id:
            live.host_id = next(iter(live.players), "")
            if live.host_id:
                live.host_username = live.players[live.host_id]["name"]
                _persist(live, host_username=live.host_username)

        # Mulai batal kalau kurang dari 2 pemain, tapi game yang sudah berjalan
        # tetap lanjut untuk pemain yang tersisa (host boleh mati).
        if len(live.players) < 2 and live.status == "starting":
            if live.start_task and not live.start_task.done():
                live.start_task.cancel()
            live.start_task = None
            live.status = "waiting"
            _persist(live, status="waiting")

        broadcast_task = live.broadcast_task
        live.broadcast_task = None
        live.dirty = False
        if broadcast_task is not None and not broadcast_task.done():
            broadcast_task.cancel()

        if not live.players:
            if live.start_task and not live.start_task.done():
                live.start_task.cancel()
            live.status = "waiting"
            _persist(live, status="waiting")
            ROOMS.pop(live.code, None)
        else:
            await _broadcast_now(live)
