from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.core.database import Base


class Run(Base):
    __tablename__ = "runs"

    id = Column(Integer, primary_key=True, index=True)
    player_id = Column(Integer, ForeignKey("players.id"), nullable=False, index=True)
    level_id = Column(Integer, ForeignKey("levels.id"), nullable=False, index=True)
    status = Column(String(20), default="active", nullable=False)
    started_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    finished_at = Column(DateTime(timezone=True), nullable=True)
    time_ms = Column(Integer, nullable=True)
    coins = Column(Integer, default=0, nullable=False)
    score = Column(Integer, default=0, nullable=False)
    validated = Column(Boolean, default=False, nullable=False)

    player = relationship("Player", back_populates="runs")
    level = relationship("Level", back_populates="runs")
