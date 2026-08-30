from __future__ import annotations

import logging
import sys

from fastapi import APIRouter, FastAPI
from sqlalchemy.ext.asyncio import AsyncEngine

logger = logging.getLogger("ausbildung_automator.main")

from ausbildung_automator.auth import SharedSecretMiddleware  # noqa: E402


def create_app(secret: str, router: APIRouter, engine: AsyncEngine) -> FastAPI:
    """Build the FastAPI app with routes and auth middleware.

    Returns the raw FastAPI app — the middleware wraps it at the ASGI level
    in the caller, not here, so tests can use the same factory.
    """
    app = FastAPI(title="Ausbildung Automator", version="0.1.0")
    app.state.engine = engine
    app.include_router(router)
    return app


def main(argv: list[str] | None = None) -> None:
    """Entry point: parse config, build app, run server.

    Stdout contract: nothing is written to stdout by this function.
    Only server.run() writes the ready line after startup completes.
    All logging goes to stderr.
    """
    # Configure logging to stderr before anything else
    logging.basicConfig(
        stream=sys.stderr,
        level=logging.INFO,
        format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    )

    import os
    import pathlib

    from ausbildung_automator.api.routes import router
    from ausbildung_automator.config import resolve_settings
    from ausbildung_automator.db.engine import create_async_engine
    from ausbildung_automator.server import run

    # resolve_settings calls sys.exit(1) on bad config — stdout stays empty
    settings = resolve_settings(argv)

    # Ensure data directory exists
    pathlib.Path(settings.data_dir).mkdir(parents=True, exist_ok=True)

    db_url = f"sqlite+aiosqlite:///{settings.db_path}"
    os.environ["AUSBILDUNG_DB_URL"] = db_url

    # Run alembic migrations synchronously before starting server
    from alembic.config import Config

    from alembic import command

    # Alembic expects to be run from the root of the backend where alembic.ini is
    alembic_ini = str(pathlib.Path(__file__).parent.parent / "alembic.ini")
    alembic_dir = str(pathlib.Path(__file__).parent.parent / "alembic")
    alembic_cfg = Config(alembic_ini)
    alembic_cfg.set_main_option("script_location", alembic_dir)
    try:
        command.upgrade(alembic_cfg, "head")
    except Exception:
        logger.exception("Alembic migration failed")
        sys.exit(2)

    engine = create_async_engine(str(settings.db_path))

    app = create_app(secret=settings.secret, router=router, engine=engine)
    wrapped = SharedSecretMiddleware(app=app, secret=settings.secret)

    run(wrapped)
