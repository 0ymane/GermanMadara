# 03: Scrape Job Trigger & Background Polling

**What to build:** The user can initiate a search from the UI and watch it run. The `SearchPanel` React form takes a job/city and triggers a `POST /api/scrape` via IPC. The FastAPI backend runs the scrape job in the background, upserting results to the DB, while the UI polls a new `GET /api/scrape/{id}` endpoint to show a live progress bar until the scrape completes.

**Blocked by:** 01-source-health, 02-adapter-core

**Status:** ready-for-agent

- [ ] Create `POST /api/scrape` endpoint returning a 202 Accepted with a `scrape_job_id`
- [ ] Implement `_run_scrape` background coroutine (upserts opportunities, updates job/source statuses, logs audit events)
- [ ] Create `GET /api/scrape/{scrape_job_id}` endpoint to expose job status for polling
- [ ] Log `scrape_completed` and `scrape_failed` audit events tied to the scrape run
- [ ] Add `scrape` and `scrapeStatus` IPC channels to `frontend/electron/preload.ts` and `frontend/electron/main.ts`
- [ ] Create `SearchPanel` React component that submits the form, polls status every 2s, and displays a `<Progress>` indicator
- [ ] Integrate `SourceHealthBadge` inside `SearchPanel` so source health is visible during a search
