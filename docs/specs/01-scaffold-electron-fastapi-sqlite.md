# Spec: Scaffold Electron + FastAPI + SQLite Skeleton

**Status:** ready-for-agent
**Source:** `.scratch/ausbildung-v2/issues/01-scaffold-electron-fastapi-sqlite.md` (P0, blocks issues 02–14)

---

## Problem Statement

There is no runnable application. The v1 prototype in `projet/` is a monolith that predates the v2 domain model, the architecture decisions recorded in `docs/adr/`, and the code architecture standard (ADR-0026). Before any feature — scraping, scoring, letter generation, email sending — can be built, the foundational shell must exist: Electron launches, spawns the Python backend, establishes authenticated communication, initializes a properly-migrated SQLite database, and renders proof-of-life in the React frontend. Without this skeleton, every subsequent issue is blocked.

---

## Solution

Build the bare-bones desktop application shell:

1. **Electron** launches and renders a React frontend.
2. Electron spawns a **PyInstaller-frozen Python binary** as a child process.
3. The Python process starts **FastAPI** on a random available port with a per-session **shared secret**.
4. Electron discovers the port via a structured stdout protocol and authenticates all requests with the shared secret.
5. React fetches and displays a **health-check response** from the FastAPI backend, proving the full stack is alive.
6. FastAPI initializes a **SQLite database** (WAL mode) and runs **Alembic migrations** on startup, creating all core tables — including `audit_events` as an append-only, immutable legal record from day one (ADR-0021).
7. The app works **offline** for all local operations (reviewing, editing, browsing local data). Only scraping, AI generation, and email sending require network connectivity.

---

## User Stories

1. As an Ausbildung seeker, I want to launch the desktop app so that I can begin searching for and managing my Ausbildung applications.
2. As an Ausbildung seeker, I want the app to start without requiring me to install Python, Node.js, or any other runtime so that I can use it on a school or family computer without technical setup.
3. As an Ausbildung seeker, I want the app to start without requiring administrator privileges so that I can install it in my user directory on a shared computer.
4. As an Ausbildung seeker, I want the app to display a health-check indicator so that I can confirm the backend is running and the database is connected before I start working.
5. As an Ausbildung seeker, I want the app to work offline for browsing, reviewing, and editing local data so that I can use it on a laptop without a constant internet connection.
6. As an Ausbildung seeker, I want the app to start quickly (backend ready within a few seconds) so that I don't stare at a blank screen waiting for things to initialize.
7. As an Ausbildung seeker, I want the app to show a meaningful error if the backend fails to start (port conflict, missing binary, corrupt database) so that I know what went wrong instead of getting a silent blank screen.
8. As a parent of an Ausbildung seeker, I want the app to create an immutable audit trail from the very first launch so that every action my child takes is recorded and verifiable.
9. As a developer, I want all communication between Electron and FastAPI authenticated with a per-session shared secret so that no other process on the machine can send commands to the backend.
10. As a developer, I want all database schema changes managed through Alembic migrations so that schema evolution is reproducible and auditable.
11. As a developer, I want the SQLite database created in WAL mode so that concurrent reads and writes don't block each other.
12. As a developer, I want all table and column names to use the domain vocabulary from CONTEXT.md so that code, schema, and documentation speak the same language.
13. As a developer, I want the `audit_events` table to reject UPDATE and DELETE operations at the database layer so that immutability is enforced regardless of application-layer bugs.
14. As a developer, I want the Electron↔Python handshake (port discovery + shared secret exchange) to be tested so that packaging and distribution don't silently break the startup sequence.
15. As a developer, I want the health-check endpoint to report the actual state of the database (connected, WAL mode active, migration version) so that a broken database layer doesn't return a false-positive 200.

---

## Implementation Decisions

### Electron Shell

- Electron main process spawns the Python backend using `child_process.spawn`.
- The Python binary is a PyInstaller-frozen executable. Users do not need Python installed.
- Per-user install under the platform user-data location (`%LOCALAPPDATA%` on Windows) — no admin rights required.
- The React frontend is bundled inside Electron via a standard Vite + React build.

### Port Discovery & Shared Secret

- On startup, Electron generates a cryptographically random shared secret (32 bytes, hex-encoded).
- The shared secret is passed to the Python process as a command-line argument or environment variable — never written to disk.
- The Python process binds to `127.0.0.1:0` (OS-assigned available port), starts FastAPI, and prints a structured startup message to stdout of the form `{"port": 8421, "status": "ready"}`.
- Electron reads stdout, parses the port, and holds it in memory.
- All HTTP requests from Electron to FastAPI carry the shared secret in an `Authorization: Bearer <secret>` header.
- FastAPI middleware rejects any request without a valid shared secret with 401.

### Crash & Error Handling

- If the Python process exits unexpectedly, Electron detects the `exit` event on the child process and shows an error screen with the last N lines of stderr.
- If the port message is not reported within a timeout (10 seconds), Electron shows a startup failure screen.
- The health-check endpoint reports real database state: connection status, WAL mode confirmation, and current Alembic migration version. If the database is unreachable (locked, missing directory, disk full), it returns 503 with a diagnostic message — never a false-positive 200.

### SQLite & Alembic

- Database file stored in the application's per-user data directory.
- WAL mode enabled via `PRAGMA journal_mode=WAL` on connection.
- Alembic runs `upgrade head` on every startup, before the FastAPI server accepts requests.
- Migrations are forward-only in production (no downgrade support needed for a desktop app).

### Core Schema (Initial Migration)

All 14 tables are created in a single initial migration. Table and column names follow the domain vocabulary in CONTEXT.md.

| Table | Domain Entity | Key Columns | Notes |
|---|---|---|---|
| `opportunities` | Opportunity | `id`, `source_id`, `title`, `company_name`, `city`, `source_url`, `raw_payload`, `scraped_at`, `match_score`, `criteria_profile_id` | `source_url` is the dedup key. `raw_payload` stores full HTML/JSON (ADR-0019). `match_score` is static (ADR-0007). |
| `sources` | Source | `id`, `name`, `health_status`, `last_check` | Health status: `ok` / `timeout` / `error` (ADR-0014). |
| `scrape_jobs` | Scrape Job | `id`, `source_id`, `query`, `status`, `started_at`, `completed_at`, `result_count`, `error_message` | `query` stored as JSON. Status: pending / running / completed / failed / interrupted (ADR-0005). |
| `criteria_profiles` | Criteria Profile | `id`, `name`, `is_active`, `hard_filters`, `soft_weights`, `created_at` | `hard_filters` and `soft_weights` stored as JSON. One profile marked `is_active` at a time. |
| `match_evaluations` | Match Evaluation | `id`, `opportunity_id`, `criteria_profile_id`, `rule_score`, `rule_details`, `model_score`, `model_explanation`, `user_override`, `user_notes`, `final_score`, `scored_at` | Decomposed evaluation (ADR-0022). |
| `applications` | Application | `id`, `opportunity_id` (UNIQUE), `current_status`, `date_applied`, `created_at` | At most one Application per Opportunity. `current_status` is a status kind (ADR-0008). |
| `cover_letters` | Cover Letter | `id`, `application_id` (UNIQUE), `draft_status`, `created_at` | Exactly one per Application. `draft_status`: draft / approved / sent. |
| `correspondence` | Correspondence | `id`, `application_id`, `correspondence_type`, `draft_status`, `created_at` | Type: follow_up / thank_you / inquiry. Zero or more per Application. |
| `document_versions` | Document Version | `id`, `entity_type`, `entity_id`, `version_number`, `content`, `was_edited`, `edit_distance`, `generated_by_provider`, `generated_by_model`, `created_at` | Tracks every generation/edit (ADR-0020). UNIQUE on (`entity_id`, `version_number`). |
| `status_history` | Status History | `id`, `application_id`, `status`, `changed_by`, `source_email_id`, `changed_at`, `notes` | Immutable audit trail of status transitions. |
| `audit_events` | Audit Event | `id`, `event_type`, `entity_type`, `entity_id`, `metadata`, `actor`, `created_at` | Append-only legal record (ADR-0021). UPDATE and DELETE blocked at the database layer. |
| `ai_usage` | AI Usage | `id`, `entity_type`, `entity_id`, `provider`, `model`, `was_fallback`, `prompt_tokens`, `completion_tokens`, `cost_usd`, `created_at` | Provenance tracking for every AI generation. |
| `subscriptions` | Subscription | `id`, `tier`, `started_at`, `expires_at`, `is_active` | Tier: free / paid. |
| `usage_limits` | Usage Limit | `id`, `subscription_id`, `limit_type`, `max_value`, `current_value`, `period_start`, `period_end` | Tracks scrapes/month, letters/month against tier caps. |

### audit_events Immutability Enforcement

The `audit_events` table carries two SQLite triggers that make UPDATE and DELETE fail at the database layer, so no application-layer bug can bypass immutability. This snippet encodes the decision more precisely than prose (from the draft issue):

```sql
CREATE TRIGGER audit_events_no_update
BEFORE UPDATE ON audit_events
BEGIN
    SELECT RAISE(ABORT, 'audit_events is append-only: UPDATE not permitted');
END;

CREATE TRIGGER audit_events_no_delete
BEFORE DELETE ON audit_events
BEGIN
    SELECT RAISE(ABORT, 'audit_events is append-only: DELETE not permitted');
END;
```

The seam test must actually attempt UPDATE and DELETE against the table and assert they are rejected.

### Offline Capability

- All local operations (browsing Opportunities, editing Cover Letters, reviewing status) work without network.
- Network-dependent operations (scraping, AI generation, email sending) degrade gracefully with user-visible indicators when offline.
- The health-check endpoint checks local database state only and requires no network access.

---

## Testing Decisions

Testing should verify external behavior through the seams, not implementation details. The three seams are each a distinct boundary with a distinct failure mode; all three are kept.

### Seam 1: Health-check API Boundary

The FastAPI health-check endpoint is the highest boundary for proving the backend is alive and the database is properly initialized.

**What makes a good test here:** Hit the real endpoint through the HTTP interface. Assert it returns connection status, WAL mode confirmation, and Alembic migration version. Assert requests without the shared secret are rejected with 401. Assert the unhappy path: when the database is unreachable, the endpoint returns 503 with a diagnostic — never a false-positive 200.

**Tests:**
- `GET /health` with valid shared secret → 200 with `{db_connected: true, wal_mode: true, migration_version: "..."}`.
- `GET /health` without shared secret → 401 Unauthorized.
- `GET /health` with an invalid shared secret → 401 Unauthorized.
- `GET /health` when the database file is inaccessible → 503 with a diagnostic message.

**Not tested at this seam:** Electron rendering, React UI, child process spawning (those are Seam 3).

### Seam 2: Alembic Migration Boundary

Run `alembic upgrade head` against a fresh in-memory SQLite and assert the schema matches expectations.

**What makes a good test here:** Assert against an explicit expected schema — table names, column names, column types, constraints — not a bare count. This gives a living, version-controlled schema definition that the test enforces. For `audit_events` specifically, assert immutability behaviorally: INSERT a row, attempt an UPDATE, assert it raises; attempt a DELETE, assert it raises. This proves the triggers work, not just that they exist.

**Tests:**
- All 14 tables exist after `alembic upgrade head`.
- Each table has the expected columns with correct types and constraints (explicit schema assertion, not count).
- `opportunities.source_url` has a unique or dedup-relevant index.
- `applications.opportunity_id` has a UNIQUE constraint.
- `cover_letters.application_id` has a UNIQUE constraint.
- `document_versions` has a UNIQUE constraint on (`entity_id`, `version_number`).
- `audit_events`: INSERT succeeds; UPDATE raises `"audit_events is append-only: UPDATE not permitted"`; DELETE raises `"audit_events is append-only: DELETE not permitted"`.
- WAL mode is active on the test database after migration.

**Prior art:** None in the current codebase — this is the first migration.

### Seam 3: Electron ↔ Python Sidecar Handshake

The handshake between Electron and the Python child process is the highest-risk boundary in this issue. Seams 1 and 2 both presuppose the backend process started correctly; this seam tests the actually-novel part: process spawning, port agreement, shared secret exchange, and crash recovery.

**What makes a good test here:** Spawn the Python binary (or a test harness mimicking its stdout protocol), read stdout for the port announcement, make an authenticated HTTP request, and assert the response. Test failure modes: binary not found, binary crashes immediately, binary never prints the port message (timeout), port already in use.

**Tests:**
- Spawn Python process → read `{"port": N, "status": "ready"}` from stdout → `GET /health` with shared secret → 200.
- Python binary not found → Electron detects spawn failure within timeout.
- Python process crashes on startup → Electron detects the `exit` event and captures stderr.
- Python process never prints the port message → Electron times out and shows an error.
- Shared secret mismatch → requests are rejected.

**Why test this now:** A broken handshake would let Seams 1 and 2 pass in isolation while the actual app never starts. Packaging and distribution (PyInstaller freezing, per-user install, code signing, noted in the scaffold's out-of-scope) change exactly the conditions — working directory, permissions, port availability — that this handshake depends on. Deferring this test risks shipping a skeleton that only works in dev.

---

## Out of Scope

- **Any feature code** — No scraping, scoring, letter generation, email sending, or status tracking. This issue builds the empty shell only.
- **UI design or styling** — The React frontend displays the health-check response. No design system, no component library, no routing.
- **OAuth2 / Gmail** — No user authentication flows. The shared secret is internal (Electron ↔ Python), not user-facing.
- **PyInstaller packaging** — Dev mode (Electron spawning the Python interpreter) is sufficient; the stdout protocol must however be designed to work both in dev and packaged mode.
- **Auto-updater / code signing** — Distribution is a separate later issue.
- **Seed data or fixtures** — Tables are created empty. No sample Opportunities, no default Criteria Profile.
- **CI/CD pipeline** — No GitHub Actions, no automated builds. Local dev only.

---

## Further Notes

### Vocabulary Alignment

All table names, column names, status values, and code identifiers must use the terms defined in CONTEXT.md. In particular: `opportunities` not `jobs`/`listings`/`postings`; `applications` not `submissions`/`entries`; `cover_letters` not `letters`/`anschreiben`; `correspondence` not `emails`; `sources` not `platforms`/`providers`; `scrape_jobs` not `tasks`/`runs`; `criteria_profiles` not `preferences`/`settings`; `match_evaluations` not `scores`/`ratings`; `status_history` not `audit_log`/`changelog`; `audit_events` not `event_log`/`activity_log`; `document_versions` not `drafts`/`revisions`. Status values: `sent`, `no_response`, `replied`, `interview`, `rejected`, `offer`, `withdrawn`.

### ADR Compliance Checklist

Implementation must comply with the ADRs this issue touches:

| ADR | Requirement |
|---|---|
| ADR-0005 | Custom queue + SQLite persistence. Scrape Jobs persist to SQLite, survive restarts. |
| ADR-0007 | Static scoring. Match Score stored at scoring time, never recomputed. |
| ADR-0008 | Application status lives on Application, not Opportunity. Absence = not applied. |
| ADR-0014 | Source health monitoring. `sources.health_status` column. |
| ADR-0019 | Raw payload snapshot. `opportunities.raw_payload` column. |
| ADR-0020 | Document version history. `document_versions` table, not mutable drafts. |
| ADR-0021 | Audit event table. Append-only, immutable. Legal record. |
| ADR-0022 | Match evaluation decomposition. `match_evaluations` table, not single scalar. |
| ADR-0026 | Code architecture standard. Discriminated unions, branded types, frozen dataclasses, ABCs, exhaustive matching. |

### Dependency

Every other issue (02–14) depends on this skeleton being in place. This is P0 in the build priority table of the master spec.