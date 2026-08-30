from __future__ import annotations

import argparse
import os
import sys
from dataclasses import dataclass
from pathlib import Path

import platformdirs


@dataclass(frozen=True, slots=True)
class Settings:
    """Immutable application configuration.

    Resolution order: CLI args → env vars → platformdirs defaults.
    """

    secret: str
    data_dir: Path
    db_path: Path


def _default_data_dir() -> Path:
    return Path(platformdirs.user_data_dir("ausbildung-automator", "ausbildung"))


def _parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        prog="ausbildung_automator",
        description="Ausbildung Automator backend server",
    )
    parser.add_argument(
        "--secret",
        type=str,
        default=None,
        help="Shared secret for bearer auth (or set AUSBILDUNG_SECRET env var)",
    )
    parser.add_argument(
        "--data-dir",
        type=str,
        default=None,
        help="Data directory path (or set AUSBILDUNG_DATA_DIR env var)",
    )
    parser.add_argument(
        "--db-path",
        type=str,
        default=None,
        help="SQLite database path (or set AUSBILDUNG_DB_PATH env var)",
    )
    return parser.parse_args(argv)


def resolve_settings(argv: list[str] | None = None) -> Settings:
    """Build a frozen Settings from CLI args, falling back to env vars, then defaults.

    Exits with code 1 and an error on stderr if the secret is not provided.
    Exits with code 1 if --data-dir points to a file instead of a directory.
    """
    args = _parse_args(argv)

    secret = args.secret or os.environ.get("AUSBILDUNG_SECRET")
    if not secret:
        print(
            "Error: --secret argument or AUSBILDUNG_SECRET environment variable is required",
            file=sys.stderr,
        )
        sys.exit(1)

    data_dir_str = args.data_dir or os.environ.get("AUSBILDUNG_DATA_DIR")
    data_dir = Path(data_dir_str) if data_dir_str else _default_data_dir()

    if data_dir.exists() and not data_dir.is_dir():
        print(
            f"Error: --data-dir path exists but is not a directory: {data_dir}",
            file=sys.stderr,
        )
        sys.exit(1)

    db_path_str = args.db_path or os.environ.get("AUSBILDUNG_DB_PATH")
    db_path = Path(db_path_str) if db_path_str else data_dir / "ausbildung.db"

    return Settings(secret=secret, data_dir=data_dir, db_path=db_path)
