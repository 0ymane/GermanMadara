from __future__ import annotations

from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Integer, Text
from sqlalchemy.orm import Mapped, mapped_column

from ausbildung_automator.models.base import Base, IdMixin


class UsageLimit(IdMixin, Base):
    """Tracks usage against subscription limits."""

    __tablename__ = "usage_limits"

    subscription_id: Mapped[str] = mapped_column(
        Text, ForeignKey("subscriptions.id"), nullable=False
    )
    limit_type: Mapped[str] = mapped_column(Text, nullable=False)
    max_value: Mapped[int] = mapped_column(Integer, nullable=False)
    current_value: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    period_start: Mapped[datetime] = mapped_column(DateTime, nullable=False)
    period_end: Mapped[datetime] = mapped_column(DateTime, nullable=False)
