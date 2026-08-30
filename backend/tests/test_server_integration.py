from __future__ import annotations

import json
import subprocess
from pathlib import Path

import httpx

BACKEND_DIR = Path(__file__).resolve().parent.parent
PYTHON = str(BACKEND_DIR / ".venv" / "Scripts" / "python.exe")
MODULE = "ausbildung_automator"


def _spawn_server(
    *extra_args: str,
    secret: str = "integration-test-secret",
    env_override: dict[str, str] | None = None,
) -> subprocess.Popen[str]:
    """Spawn the server as a subprocess, returning the Popen handle."""
    import os

    env = os.environ.copy()
    if env_override:
        env.update(env_override)

    args = [PYTHON, "-m", MODULE]
    if secret:
        args.append(f"--secret={secret}")
    args.extend(extra_args)

    return subprocess.Popen(
        args,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
        cwd=str(BACKEND_DIR),
        env=env,
    )


def _kill_server(proc: subprocess.Popen[str]) -> None:
    """Terminate the server and consume remaining output."""
    proc.terminate()
    try:
        proc.wait(timeout=5)
    except subprocess.TimeoutExpired:
        proc.kill()
        proc.wait(timeout=5)


class TestServerHappyPath:
    """Integration: spawn real process, assert stdout protocol, curl /health."""

    def test_server_starts_and_serves_health(self) -> None:
        import os
        import tempfile
        with tempfile.NamedTemporaryFile(delete=False, suffix=".db") as f:
            temp_db = f.name

        proc = _spawn_server(f"--db-path={temp_db}")
        try:
            assert proc.stdout is not None
            first_line = proc.stdout.readline()

            ready = json.loads(first_line)
            assert ready["status"] == "ready"
            assert isinstance(ready["port"], int)
            assert ready["port"] > 0

            port = ready["port"]
            response = httpx.get(
                f"http://127.0.0.1:{port}/health",
                headers={"Authorization": "Bearer integration-test-secret"},
                timeout=5.0,
            )

            assert response.status_code == 200
            body = response.json()
            assert body["db_connected"] is True
            assert body["wal_mode"] is True
            assert body["migration_version"] is not None
        finally:
            _kill_server(proc)
            try:
                os.unlink(temp_db)
            except OSError:
                pass

    def test_stdout_nothing_before_ready_line(self) -> None:
        """The ready JSON must be the very first bytes on stdout.

        No log preamble, no blank lines, no BOM.
        """
        import os
        import tempfile
        with tempfile.NamedTemporaryFile(delete=False, suffix=".db") as f:
            temp_db = f.name

        proc = _spawn_server(f"--db-path={temp_db}")
        try:
            assert proc.stdout is not None
            raw = proc.stdout.readline()

            # The line should start with '{' — no preceding whitespace, BOM, or log text
            assert raw.lstrip("\ufeff") == raw, "stdout has a BOM before ready line"
            stripped = raw.strip()
            assert stripped.startswith("{"), f"First stdout byte is not '{{': got {raw[:20]!r}"

            ready = json.loads(stripped)
            assert ready["status"] == "ready"
        finally:
            _kill_server(proc)
            try:
                os.unlink(temp_db)
            except OSError:
                pass


class TestServerFailurePaths:
    """Integration: failure contract — exit codes, stdout empty, stderr informative."""

    def test_missing_secret_exits_with_code_1(self) -> None:
        """No --secret and no AUSBILDUNG_SECRET env var → exit 1, empty stdout."""
        import os

        env = os.environ.copy()
        env.pop("AUSBILDUNG_SECRET", None)

        proc = subprocess.Popen(
            [PYTHON, "-m", MODULE],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            cwd=str(BACKEND_DIR),
            env=env,
        )

        stdout, stderr = proc.communicate(timeout=10)

        assert proc.returncode == 1, f"Expected exit code 1, got {proc.returncode}"
        assert stdout == "", f"Expected empty stdout, got: {stdout!r}"
        assert len(stderr) > 0, "Expected error message on stderr"

    def test_crash_before_ready_exits_nonzero_empty_stdout(self) -> None:
        """Startup failure (e.g. invalid --data-dir) → nonzero exit, empty stdout.

        We pass a --data-dir pointing to a file (not a directory) to trigger
        a config validation error before the server starts.
        """
        import tempfile

        # Create a file where a directory is expected
        with tempfile.NamedTemporaryFile(delete=False, suffix=".not_a_dir") as f:
            fake_path = f.name

        try:
            proc = _spawn_server(f"--data-dir={fake_path}")
            stdout, stderr = proc.communicate(timeout=10)

            assert proc.returncode != 0, f"Expected nonzero exit, got {proc.returncode}"
            assert stdout == "", f"Expected empty stdout on crash, got: {stdout!r}"
            assert len(stderr) > 0, "Expected traceback/error on stderr"
        finally:
            import os
            os.unlink(fake_path)
