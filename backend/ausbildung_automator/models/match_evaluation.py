from __future__ import annotations

from datetime import datetime
from typing import Any

from sqlalchemy import DateTime, Float, ForeignKey, Text
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.sql import func

from ausbildung_automator.models.base import Base, IdMixin


class MatchEvaluation(IdMixin, Base):
    """Decomposed evaluation of an Opportunity against a Criteria Profile.

    Single source of truth for scoring (ADR-0022).
    rule_details stored as JSON.
    """

    __tablename__ = "match_evaluations"

    opportunity_id: Mapped[str] = mapped_column(
        Text, ForeignKey("opportunities.id"), nullable=False
    )
    criteria_profile_id: Mapped[str] = mapped_column(
        Text, ForeignKey("criteria_profiles.id"), nullable=False
    )
    rule_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    rule_details: Mapped[dict[str, Any] | None] = mapped_column(nullable=True)
    model_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    model_explanation: Mapped[str | None] = mapped_column(Text, nullable=True)
    user_override: Mapped[float | None] = mapped_column(Float, nullable=True)
    user_notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    final_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    scored_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
