from __future__ import annotations

from datetime import datetime

from sqlalchemy import Boolean, DateTime, Integer, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.sql import func

from ausbildung_automator.models.base import Base, IdMixin


class DocumentVersion(IdMixin, Base):
    """Tracks every generation and edit of a Cover Letter or Correspondence."""

    __tablename__ = "document_versions"
    __table_args__ = (UniqueConstraint("entity_id", "version_number"),)

    entity_type: Mapped[str] = mapped_column(Text, nullable=False)
    entity_id: Mapped[str] = mapped_column(Text, nullable=False)
    version_number: Mapped[int] = mapped_column(Integer, nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    was_edited: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    edit_distance: Mapped[int | None] = mapped_column(Integer, nullable=True)
    generated_by_provider: Mapped[str | None] = mapped_column(Text, nullable=True)
    generated_by_model: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
