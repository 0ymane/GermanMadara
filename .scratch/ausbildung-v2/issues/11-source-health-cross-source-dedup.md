# 11: Source health monitoring + cross-source deduplication

**What to build:** Infrastructure for running multiple Sources reliably. Source health status (ok/timeout/error) is already tracked per-Source from ticket 02, but this ticket adds: cross-source deduplication so the same job posted on both Arbeitsagentur and Stepstone produces one Opportunity, not two. Dedup key: normalized `source_url` OR `sha256(job_title.lower() + "|" + company_name.lower())[:16]`. This ticket also prepares the adapter interface for adding Stepstone and Ausbildung.de adapters later — the contract is enforced by fixture contract tests that every adapter must pass. Source health dashboard shows all Sources with last_check timestamp, health status, and result counts.

**Blocked by:** 02 (Scrape and display Arbeitsagentur Opportunities).

**Status:** ready-for-agent

- [ ] Cross-source dedup logic: before inserting an Opportunity, check dedup key against existing Opportunities
- [ ] Dedup key: normalized source_url (preferred) OR sha256(job_title.lower() + "|" + company_name.lower())[:16] (fallback)
- [ ] If duplicate found: update metadata (e.g., last_seen_at), don't create a new row
- [ ] Source health dashboard in React UI: table of all Sources with name, health (ok/timeout/error), last_check, last scrape result count
- [ ] Health status persisted in `sources` table with `health` and `last_check` columns
- [ ] Fixture contract test suite: defines the Opportunity schema contract that every adapter must produce (canonical_url, source_id, posted_at, location, title, description_html, company_name, salary_min, salary_max)
- [ ] Contract test runs against Arbeitsagentur adapter (already implemented) to validate
- [ ] Contract test provides the harness for future Stepstone and Ausbildung.de adapters (they must pass the same contract)
- [ ] Test: same job from two Sources → one Opportunity row (dedup key collision)
- [ ] Test: different jobs from two Sources → two Opportunity rows (no false dedup)
- [ ] Test: Source health updated correctly after successful/failed/timeout scrape
- [ ] Test: health dashboard shows correct status for each Source
