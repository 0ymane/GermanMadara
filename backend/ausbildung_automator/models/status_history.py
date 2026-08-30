from __future__ import annotations

from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Text
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.sql import func

from ausbildung_automator.models.base import Base, IdMixin


class StatusHistory(IdMixin, Base):
    """Immutable audit trail of status transitions for an Application."""

    __tablename__ = "status_history"

    application_id: Mapped[str] = mapped_column(
        Text, ForeignKey("applications.id"), nullable=False
    )
    status: Mapped[str] = mapped_column(Text, nullable=False)
    changed_by: Mapped[str] = mapped_column(Text, nullable=False)
    source_email_id: Mapped[str | None] = mapped_column(Text, nullable=True)
    changed_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
