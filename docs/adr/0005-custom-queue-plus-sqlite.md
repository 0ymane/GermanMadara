# Custom in-memory queue with SQLite persistence for job orchestration

We chose a custom in-memory queue backed by SQLite for scraping job orchestration, rejecting FastAPI BackgroundTasks (no persistence), Celery + Redis (overkill for desktop), and APScheduler as the primary engine.

FastAPI BackgroundTasks was rejected because jobs vanish if the process dies — no persistence, no status tracking, no recovery. Celery + Redis was rejected because it requires running a separate Redis server, which is unacceptable for a consumer desktop app. APScheduler was rejected as the primary engine because it solves periodic triggers, not "run this job right now with live progress."

The custom queue persists jobs to SQLite so they survive app restarts. Interrupted jobs (from app crash or forced quit) are marked INTERRUPTED on next startup and can be resumed. Live progress streams to Electron via SSE (Server-Sent Events) from FastAPI.

APScheduler is planned as a secondary layer for scheduled runs (e.g., "check for new postings every morning"), feeding jobs into the same queue. It is not the core engine.
