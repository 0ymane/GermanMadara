from __future__ import annotations

import os
import subprocess
import tempfile
from collections.abc import AsyncGenerator
from pathlib import Path
from typing import Final

import httpx
import pytest
from httpx import ASGITransport
from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession

from ausbildung_automator.db.engine import async_session, create_async_engine

TEST_SECRET: Final[str] = "test-secret-for-unit-tests"


@pytest.fixture
def test_secret() -> str:
    return TEST_SECRET


@pytest.fixture
def temp_db_path() -> str:
    fd, path = tempfile.mkstemp(suffix=".db")
    os.close(fd)
    yield path
    os.unlink(path)


@pytest.fixture
async def migrated_db(temp_db_path: str) -> str:
    db_url = f"sqlite+aiosqlite:///{temp_db_path}"
    os.environ["AUSBILDUNG_DB_URL"] = db_url

    backend_dir = Path(__file__).parent.parent
    env = os.environ.copy()
    env["AUSBILDUNG_DB_URL"] = db_url

    import sys
    # Run migrations in a subprocess to avoid asyncio loop conflicts
    subprocess.run(
        [sys.executable, "-m", "alembic", "upgrade", "head"],
        cwd=str(backend_dir),
        env=env,
        check=True,
    )

    return temp_db_path


@pytest.fixture
async def db_engine(migrated_db: str) -> AsyncGenerator[AsyncEngine]:
    engine = create_async_engine(migrated_db)
    yield engine
    await engine.dispose()


@pytest.fixture
async def db_session(db_engine: AsyncEngine) -> AsyncGenerator[AsyncSession]:
    async with async_session(db_engine) as session:
        yield session


@pytest.fixture
async def client(test_secret: str, db_engine: AsyncEngine) -> AsyncGenerator[httpx.AsyncClient]:
    from ausbildung_automator.api.routes import router
    from ausbildung_automator.auth import SharedSecretMiddleware
    from ausbildung_automator.main import create_app

    app = create_app(secret=test_secret, router=router, engine=db_engine)
    wrapped = SharedSecretMiddleware(app=app, secret=test_secret)

    transport = ASGITransport(app=wrapped)  # type: ignore[arg-type]
    async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as c:
        yield c
