from __future__ import annotations

import logging
from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession
from sqlalchemy.ext.asyncio import create_async_engine as sqla_create_async_engine

logger = logging.getLogger(__name__)


def create_async_engine(db_path: str) -> AsyncEngine:
    """Create an async SQLAlchemy engine with WAL mode and foreign keys enabled.

    db_path should be an absolute path to the sqlite database file.
    """
    url = f"sqlite+aiosqlite:///{db_path}"

    engine = sqla_create_async_engine(
        url,
        echo=False,
    )

    # Attach listeners for PRAGMA journal_mode=WAL and PRAGMA foreign_keys=ON
    from typing import Any

    from sqlalchemy import event
    @event.listens_for(engine.sync_engine, "connect")
    def set_sqlite_pragma(dbapi_connection: Any, connection_record: Any) -> None:
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA journal_mode=WAL")
        cursor.execute("PRAGMA foreign_keys=ON")
        # Performance optimization for WAL mode (trades some durability for speed)
        cursor.execute("PRAGMA synchronous=NORMAL")
        cursor.close()

    return engine


@asynccontextmanager
async def async_session(engine: AsyncEngine) -> AsyncGenerator[AsyncSession]:
    """Provide a transactional scope around a series of operations.

    Per ADR-0026 Rule 5: Every resource with a lifecycle uses a context manager.
    No manual commit/rollback. Commits on success, rollbacks on exception.
    """
    session = AsyncSession(engine, expire_on_commit=False)
    try:
        yield session
        await session.commit()
    except Exception:
        await session.rollback()
        raise
    finally:
        await session.close()
