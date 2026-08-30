from __future__ import annotations

from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Text
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.sql import func

from ausbildung_automator.models.base import Base, IdMixin


class Correspondence(IdMixin, Base):
    """Follow-up, thank-you, or inquiry for an Application."""

    __tablename__ = "correspondence"

    application_id: Mapped[str] = mapped_column(
        Text, ForeignKey("applications.id"), nullable=False
    )
    correspondence_type: Mapped[str] = mapped_column(Text, nullable=False)
    draft_status: Mapped[str] = mapped_column(Text, nullable=False, default="draft")
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
