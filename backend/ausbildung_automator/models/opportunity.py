from __future__ import annotations

from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.sql import func

from ausbildung_automator.models.base import Base, IdMixin


class Opportunity(IdMixin, Base):
    """A scraped job posting from a Source. Pure scraped output.

    No match_score — that lives on match_evaluations.final_score.
    No criteria_profile_id — that lives on match_evaluations.
    source_url is the dedup key (UNIQUE).
    raw_payload stores full HTML/JSON (ADR-0019).
    """

    __tablename__ = "opportunities"
    __table_args__ = (UniqueConstraint("source_url"),)

    source_id: Mapped[str] = mapped_column(Text, ForeignKey("sources.id"), nullable=False)
    title: Mapped[str] = mapped_column(Text, nullable=False)
    company_name: Mapped[str] = mapped_column(Text, nullable=False)
    city: Mapped[str] = mapped_column(Text, nullable=False)
    source_url: Mapped[str] = mapped_column(Text, nullable=False)
    raw_payload: Mapped[str | None] = mapped_column(Text, nullable=True)
    scraped_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
