from sqlalchemy import Column, DateTime, Integer, String
from sqlalchemy.sql import func

from app.core.database import Base


class RoomRecord(Base):
    __tablename__ = "rooms"

    code = Column(String(6), primary_key=True)
    host_username = Column(String(50), nullable=False)
    stage = Column(Integer, default=1, nullable=False)
    status = Column(String(16), default="waiting", nullable=False)
    created_at = Column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )
