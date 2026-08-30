from __future__ import annotations

import uuid
from typing import Any, ClassVar

from sqlalchemy import JSON, Text
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    """Shared declarative base for all models.

    Provides uuid7-based TEXT primary key and JSON type mapping.
    """

    type_annotation_map: ClassVar[dict[type, Any]] = {
        dict[str, Any]: JSON,
    }


def generate_uuid7() -> str:
    """Generate a UUIDv7 string for use as a primary key.

    UUIDv7 provides chronological ordering — beneficial for audit_events
    and any table where insertion order matters for debugging or querying.
    Requires Python 3.14+.
    """
    return str(uuid.uuid7())


class IdMixin:
    """Mixin providing a uuid7-based TEXT primary key."""

    id: Mapped[str] = mapped_column(Text, primary_key=True, default=generate_uuid7)
