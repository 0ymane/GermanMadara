from __future__ import annotations

import json
import secrets
from collections.abc import Callable
from typing import Any

# ASGI type aliases
Scope = dict[str, Any]
Receive = Callable[..., Any]
Send = Callable[..., Any]
ASGIApp = Callable[[Scope, Receive, Send], Any]


class SharedSecretMiddleware:
    """Pure ASGI middleware enforcing Bearer token auth on every request.

    Uses secrets.compare_digest for constant-time comparison to prevent
    timing attacks. Wraps the entire ASGI app — no route escapes auth.
    """

    def __init__(self, app: ASGIApp, secret: str) -> None:
        self._app = app
        self._secret = secret

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self._app(scope, receive, send)
            return

        headers = dict(scope.get("headers", []))
        auth_value = headers.get(b"authorization", b"").decode("latin-1")

        if not auth_value.startswith("Bearer "):
            await self._send_401(send)
            return

        token = auth_value[len("Bearer "):]
        if not secrets.compare_digest(token, self._secret):
            await self._send_401(send)
            return

        await self._app(scope, receive, send)

    @staticmethod
    async def _send_401(send: Send) -> None:
        body = json.dumps({"detail": "Unauthorized"}).encode("utf-8")
        await send({
            "type": "http.response.start",
            "status": 401,
            "headers": [
                [b"content-type", b"application/json"],
                [b"content-length", str(len(body)).encode("latin-1")],
            ],
        })
        await send({
            "type": "http.response.body",
            "body": body,
        })
