from __future__ import annotations

from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.sql import func

from ausbildung_automator.models.base import Base, IdMixin


class CoverLetter(IdMixin, Base):
    """The generated DIN 5008 Cover Letter for an Application. Exactly one per Application."""

    __tablename__ = "cover_letters"
    __table_args__ = (UniqueConstraint("application_id"),)

    application_id: Mapped[str] = mapped_column(
        Text, ForeignKey("applications.id"), nullable=False
    )
    draft_status: Mapped[str] = mapped_column(Text, nullable=False, default="draft")
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
