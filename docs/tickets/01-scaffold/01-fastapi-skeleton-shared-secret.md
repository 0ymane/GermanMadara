# 01: FastAPI skeleton with shared secret and stdout port protocol

**What to build:** A standalone Python FastAPI server that can be started from the command line, accepts a shared secret via CLI argument or environment variable, binds to a random available port on `127.0.0.1`, and prints a structured startup message (`{"port": N, "status": "ready"}`) to stdout. The server serves a `GET /health` endpoint that returns a stub 200 response with a fixed shape (`{db_connected, wal_mode, migration_version}` — hardcoded values for now, no real database). Shared-secret middleware rejects any request missing or carrying an invalid `Authorization: Bearer <secret>` header with 401. Runnable and testable without Electron: `python main.py --secret=xyz`, then `curl` it.

The `/health` response shape is defined here so that ticket 02 replaces stub values with real database state without changing the contract. Designing the contract once avoids rework.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] FastAPI server starts on a random available port bound to `127.0.0.1`
- [ ] Server accepts shared secret via `--secret` CLI argument or `AUSBILDUNG_SECRET` environment variable
- [ ] Server prints `{"port": <N>, "status": "ready"}` to stdout once it is accepting connections — nothing else on stdout before this line
- [ ] `GET /health` with valid `Authorization: Bearer <secret>` returns 200 with body shape `{"db_connected": false, "wal_mode": false, "migration_version": null}` (stub values)
- [ ] `GET /health` without `Authorization` header returns 401
- [ ] `GET /health` with an invalid secret returns 401
- [ ] Shared-secret middleware applies to all routes, not just `/health`
- [ ] Code follows ADR-0026: frozen dataclasses, no bare-string IDs, no mutable state where avoidable
