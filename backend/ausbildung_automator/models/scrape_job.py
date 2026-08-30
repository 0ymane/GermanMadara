from __future__ import annotations

from datetime import datetime
from typing import Any

from sqlalchemy import DateTime, ForeignKey, Integer, Text
from sqlalchemy.orm import Mapped, mapped_column

from ausbildung_automator.models.base import Base, IdMixin


class ScrapeJob(IdMixin, Base):
    """A background task that scrapes one Source with a given Query.

    query stored as JSON. Status: pending / running / completed / failed / interrupted.
    """

    __tablename__ = "scrape_jobs"

    source_id: Mapped[str] = mapped_column(Text, ForeignKey("sources.id"), nullable=False)
    query: Mapped[dict[str, Any]] = mapped_column(nullable=False)
    status: Mapped[str] = mapped_column(Text, nullable=False, default="pending")
    started_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    result_count: Mapped[int | None] = mapped_column(Integer, nullable=True)
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)
