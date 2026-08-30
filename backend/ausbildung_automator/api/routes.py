from __future__ import annotations

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel
from sqlalchemy import text


class HealthReport(BaseModel, frozen=True):
    """Health check response shape.

    Stub values now — ticket 02 replaces with real DB state
    without changing this contract.
    """

    db_connected: bool
    wal_mode: bool
    migration_version: str | None


router = APIRouter()


@router.get("/health")
async def health(request: Request) -> HealthReport:
    engine = request.app.state.engine
    try:
        async with engine.connect() as conn:
            # Check connection
            await conn.execute(text("SELECT 1"))

            # Check WAL mode
            wal_result = await conn.execute(text("PRAGMA journal_mode"))
            wal_mode = wal_result.scalar() == "wal"

            # Check migration version
            migration_result = await conn.execute(text("SELECT version_num FROM alembic_version"))
            migration_version = migration_result.scalar()

            return HealthReport(
                db_connected=True,
                wal_mode=wal_mode,
                migration_version=migration_version,
            )
    except Exception as e:
        raise HTTPException(
            status_code=503,
            detail=f"Database unreachable: {e}",
        ) from e
