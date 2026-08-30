from __future__ import annotations

from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, Text
from sqlalchemy.orm import Mapped, mapped_column

from ausbildung_automator.models.base import Base, IdMixin


class Subscription(IdMixin, Base):
    """User subscription status."""

    __tablename__ = "subscriptions"

    user_id: Mapped[str] = mapped_column(Text, ForeignKey("users.id"), nullable=False)
    tier: Mapped[str] = mapped_column(Text, nullable=False)
    started_at: Mapped[datetime] = mapped_column(DateTime, nullable=False)
    expires_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
