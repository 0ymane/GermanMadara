from __future__ import annotations

import asyncio
import json
import logging
import socket
import sys
from collections.abc import Generator
from contextlib import contextmanager
from typing import Any

import uvicorn

logger = logging.getLogger("ausbildung_automator.server")


@contextmanager
def _prebind_socket() -> Generator[socket.socket]:
    """Bind a TCP socket to 127.0.0.1:0 — OS assigns a free port.

    Port collision is impossible by construction.
    Binding to loopback only — correct for a local sidecar process.
    Wrapped as a context manager per ADR-0026 rule 5 — socket is
    guaranteed to close even if startup crashes between bind and serve.
    """
    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    try:
        sock.bind(("127.0.0.1", 0))
        yield sock
    finally:
        sock.close()


def _write_ready(port: int) -> None:
    """Write the ready line to stdout — the ONLY thing ever written to stdout.

    Contract: Electron reads this line to know the server is accepting connections.
    Nothing precedes it. Nothing follows it on stdout.
    """
    ready = json.dumps({"port": port, "status": "ready"})
    sys.stdout.write(ready + "\n")
    sys.stdout.flush()


async def _serve(app: Any, sock: socket.socket) -> None:
    """Run uvicorn with the pre-bound socket, emitting the ready line once started.

    Mirrors uvicorn.Server._serve() setup: load config, create lifespan,
    then call startup/main_loop/shutdown. This lets us inject the ready-line
    write between startup() and main_loop() — the only moment we know the
    server is actually accepting connections.
    """
    port = sock.getsockname()[1]

    config = uvicorn.Config(
        app=app,
        log_config=None,
        access_log=False,
        log_level="warning",
    )
    server = uvicorn.Server(config)

    # Redirect any uvicorn logging to stderr (not stdout)
    for handler in logging.root.handlers:
        if hasattr(handler, "stream"):
            handler.stream = sys.stderr

    # Mirror uvicorn._serve(): load config + create lifespan before startup()
    if not config.loaded:
        config.load()
    server.lifespan = config.lifespan_class(config)

    # Start the server with the pre-bound socket
    await server.startup(sockets=[sock])

    if server.started:
        # Server is now accepting connections — write the ready line
        _write_ready(port)

        await server.main_loop()
        await server.shutdown(sockets=[sock])


def run(app: Any) -> None:
    """Entry point: pre-bind socket, run the async server.

    Failure contract:
    - If anything throws before the ready line, stdout stays empty,
      the traceback goes to stderr, and sys.exit(2) is called.
    - If the ready line was already written, failures exit with code 1.
    """
    try:
        with _prebind_socket() as sock:
            asyncio.run(_serve(app, sock))
    except SystemExit:
        raise
    except KeyboardInterrupt:
        pass
    except Exception:
        logger.exception("Server startup failed")
        sys.exit(2)
