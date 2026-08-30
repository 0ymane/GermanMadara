from __future__ import annotations

from datetime import datetime
from typing import Any

from sqlalchemy import Boolean, DateTime, Text
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.sql import func

from ausbildung_automator.models.base import Base, IdMixin


class CriteriaProfile(IdMixin, Base):
    """User's structured search preferences.

    hard_filters and soft_weights stored as JSON.
    One profile marked is_active at a time.
    """

    __tablename__ = "criteria_profiles"

    name: Mapped[str] = mapped_column(Text, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    hard_filters: Mapped[dict[str, Any]] = mapped_column(nullable=False)
    soft_weights: Mapped[dict[str, Any]] = mapped_column(nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
