# 02: Alembic migration with all core tables and audit_events immutability

**What to build:** SQLite database initialization with WAL mode and an Alembic migration that creates all 14 core tables with correct columns, types, constraints, and foreign keys per the spec's schema table. The `audit_events` table carries two SQLite triggers that reject UPDATE and DELETE at the database layer — immutability enforced below the application, not by it. Migrations run automatically on startup before the FastAPI server accepts requests. The `/health` endpoint (from ticket 01) now reports real database state: `db_connected` reflects actual connectivity, `wal_mode` reflects the active journal mode, `migration_version` reflects the current Alembic head. When the database is unreachable (locked file, missing directory, disk full), `/health` returns 503 with a diagnostic message — never a false-positive 200.

The stub values from ticket 01's `/health` response are replaced with real values. The response shape does not change.

**Blocked by:** 01 (FastAPI skeleton with shared secret and stdout port protocol). The `/health` response contract is defined in ticket 01; this ticket fills in real values without changing the shape, avoiding a contract redesign.

**Status:** ready-for-agent

- [ ] SQLite database file created in the application's per-user data directory
- [ ] WAL mode enabled via `PRAGMA journal_mode=WAL` on every connection
- [ ] Alembic `upgrade head` runs on startup before the server accepts requests
- [ ] All 14 tables exist after migration: `opportunities`, `sources`, `scrape_jobs`, `criteria_profiles`, `match_evaluations`, `applications`, `cover_letters`, `correspondence`, `document_versions`, `status_history`, `audit_events`, `ai_usage`, `subscriptions`, `usage_limits`
- [ ] Each table has the columns, types, and constraints specified in the spec's schema table (explicit schema assertion in tests, not a count)
- [ ] `applications.opportunity_id` has a UNIQUE constraint
- [ ] `cover_letters.application_id` has a UNIQUE constraint
- [ ] `document_versions` has a UNIQUE constraint on (`entity_id`, `version_number`)
- [ ] `audit_events`: INSERT succeeds; UPDATE raises `"audit_events is append-only: UPDATE not permitted"` at the database layer; DELETE raises `"audit_events is append-only: DELETE not permitted"` at the database layer — tested behaviorally by attempting the operations, not by checking trigger metadata
- [ ] `GET /health` returns `{"db_connected": true, "wal_mode": true, "migration_version": "<head>"}` when the database is healthy
- [ ] `GET /health` returns 503 with a diagnostic message when the database is unreachable (locked, missing directory, disk full) — never a false-positive 200
- [ ] All table and column names use CONTEXT.md domain vocabulary (no synonyms)
- [ ] Code follows ADR-0026: frozen dataclasses for all domain types, no mutable state where avoidable
