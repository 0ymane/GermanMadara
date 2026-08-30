from __future__ import annotations

from datetime import datetime

from sqlalchemy import DateTime, Text
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.sql import func

from ausbildung_automator.models.base import Base, IdMixin


class User(IdMixin, Base):
    """Ownership anchor for subscriptions. Minimal — no display_name/avatar_url.

    Those depend on ticket 06's auth mechanism (likely Google OAuth,
    which provides them for free from the profile response).
    """

    __tablename__ = "users"

    email: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
