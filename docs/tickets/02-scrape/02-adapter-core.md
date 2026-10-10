# 02: Schema Expansion & Arbeitsagentur Adapter Core

**What to build:** The foundation for scraping. The SQLite schema is expanded with the 5 new columns. A seed record for the Arbeitsagentur source is added. The `ArbeitsagenturAdapter` (using `curl_cffi`) is built and tested against local fixtures to correctly parse API JSON into our internal `Opportunity` models, handling network retries and edge cases.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Create Alembic migration adding `zip`, `salary_min`, `salary_max`, `contract_duration`, `last_seen_at` to `opportunities` table
- [ ] Include DB seed in migration: `INSERT INTO sources (id, name, health_status) VALUES ('arbeitsagentur', 'Arbeitsagentur', 'ok')`
- [ ] Update ORM `Opportunity` model and schema tests to reflect new columns
- [ ] Create adapter base (`ScrapeQuery`, `ScrapeResult`, `SourceHealth`, `ScraperAdapter` ABC)
- [ ] Implement `ArbeitsagenturAdapter` using `curl_cffi` with pagination, retries, and normalization logic
- [ ] Add fixture `arbeitsagentur_sample.json` and 9 comprehensive fixture-based unit tests for the adapter
- [ ] Add `curl-cffi>=0.16.0` to backend dependencies
