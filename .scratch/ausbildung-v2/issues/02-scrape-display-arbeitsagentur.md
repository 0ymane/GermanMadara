# 02: Scrape and display Arbeitsagentur Opportunities

**What to build:** The first working scraper — Arbeitsagentur. User types a job title and city in the React UI, clicks "Search", and sees a list of Ausbildung Opportunities with title, company, city, and salary. The scraper uses `curl_cffi` to call the Arbeitsagentur REST API with `angebotsart=4` (Ausbildung filter), `X-API-Key: jobboerse-jobsuche`, and paginates through results. Scraped Opportunities are normalized to the shared Opportunity schema and stored in SQLite. Source health (ok/timeout/error) is shown in the UI. A `scrape_completed` audit event is logged. Raw API response payloads are stored per ADR-0019 for debugging.

**Blocked by:** 01 (Scaffold Electron + FastAPI + SQLite skeleton).

**Status:** ready-for-agent

- [ ] React UI has a search form with job title and city inputs and a "Search" button
- [ ] FastAPI endpoint accepts search parameters and triggers a Scrape Job
- [ ] Arbeitsagentur adapter calls REST API with correct headers (`X-API-Key: jobboerse-jobsuche`) and params (`angebotsart=4`)
- [ ] Adapter paginates through results (page 1, 2, ... until `len(ergebnisliste) < size`)
- [ ] 0.3s good-citizen delay between pages
- [ ] Results normalized to Opportunity schema: job_title, company_name, city, zip, salary_min, salary_max, contract_duration, source_url (referenznummer as dedup key), scraped_at, raw_description
- [ ] Opportunities stored in `opportunities` table, deduplicated by source_url
- [ ] Raw API response JSON stored per Opportunity (ADR-0019)
- [ ] Scrape Job status persisted to SQLite (pending → running → completed/failed)
- [ ] Source health updated after scrape attempt (ok/timeout/error)
- [ ] Source health status visible in React UI
- [ ] Loading indicator shown while scrape is running
- [ ] `scrape_completed` audit event logged with source, result count, and duration
- [ ] Fixture-based parser test: saved Arbeitsagentur JSON → normalized Opportunity fields asserted
- [ ] Contract schema test: adapter output matches Opportunity schema (all required fields present, correct types)
- [ ] Error handling test: API timeout, empty results, malformed response → graceful degradation, no crash
