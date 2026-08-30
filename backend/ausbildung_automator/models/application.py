from __future__ import annotations

from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.sql import func

from ausbildung_automator.models.base import Base, IdMixin


class Application(IdMixin, Base):
    """An explicit job application initiated by the user for an Opportunity."""

    __tablename__ = "applications"
    __table_args__ = (UniqueConstraint("opportunity_id"),)

    opportunity_id: Mapped[str] = mapped_column(
        Text, ForeignKey("opportunities.id"), nullable=False
    )
    current_status: Mapped[str] = mapped_column(Text, nullable=False, default="sent")
    date_applied: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
