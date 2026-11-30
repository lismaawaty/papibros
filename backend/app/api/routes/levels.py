from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_db
from app.models.level import Level

router = APIRouter(prefix="/levels", tags=["levels"])


@router.get("")
def list_levels(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    levels = db.query(Level).filter(Level.is_published == True).all()  # noqa: E712
    return [
        {
            "id": level.id,
            "code": level.code,
            "name": level.name,
            "is_published": level.is_published,
        }
        for level in levels
    ]
