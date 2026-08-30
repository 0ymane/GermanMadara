# 03: Electron spawns Python backend with health-check UI and error handling

**What to build:** Electron main process generates a per-session shared secret, spawns the Python backend as a child process, reads the structured stdout port announcement, and makes authenticated HTTP requests. React frontend fetches `GET /health` and displays the result (connection status, WAL mode, migration version). Error screens for every failure mode in the handshake — this is the highest-risk seam in the scaffolding and must not be tested only on the happy path.

The full stack is demoable end-to-end: launch the Electron app → Python backend starts → health-check response appears in the React UI. This is proof-of-life for the entire architecture.

**Blocked by:** 02 (Alembic migration with all core tables). The backend must return real database state from `/health` so the UI displays meaningful information, not stub values.

**Status:** ready-for-agent

- [ ] Electron generates a cryptographically random shared secret (32 bytes, hex-encoded) on startup
- [ ] Electron spawns the Python process, passing the shared secret via CLI argument or environment variable (never written to disk)
- [ ] Electron reads `{"port": N, "status": "ready"}` from the child process's stdout and stores the port in memory
- [ ] React frontend fetches `GET /health` with the shared secret and displays the response (db_connected, wal_mode, migration_version)
- [ ] When the Python binary is not found, Electron shows an error screen within the startup timeout — not a silent blank screen
- [ ] When the Python process crashes on startup, Electron detects the `exit` event, captures the last N lines of stderr, and shows them in an error screen
- [ ] When the Python process never prints the port message, Electron times out (10 seconds) and shows a startup failure screen
- [ ] When the shared secret is mismatched (sanity check), authenticated requests are rejected
- [ ] When the Python process exits unexpectedly after startup, Electron detects it and shows an error screen
- [ ] The app launches and renders the health-check without network connectivity (offline-capable for local operations)
- [ ] The stdout protocol works identically whether the Python process is run via `python main.py` (dev) or as a PyInstaller-frozen binary (packaged)
