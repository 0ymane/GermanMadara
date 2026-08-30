from __future__ import annotations

from datetime import datetime

from sqlalchemy import DateTime, Text
from sqlalchemy.orm import Mapped, mapped_column

from ausbildung_automator.models.base import Base, IdMixin


class Source(IdMixin, Base):
    """A job board or API from which Opportunities are scraped.

    health_status: ok / timeout / error (ADR-0014).
    """

    __tablename__ = "sources"

    name: Mapped[str] = mapped_column(Text, nullable=False)
    health_status: Mapped[str] = mapped_column(Text, nullable=False, default="ok")
    last_check: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
