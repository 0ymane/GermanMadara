# Spec: Ausbildung Automator v2

## Problem Statement

German Ausbildung (vocational training) seekers aged 16–19 face a tedious, repetitive job application workflow: manually searching multiple job boards (Arbeitsagentur, Stepstone, Ausbildung.de), reading hundreds of listings, writing personalized DIN 5008 cover letters in German, emailing them out, tracking which companies have responded, and following up on silence. The existing v1 prototype (projet/) works but lacks proper domain modeling, scoring, correspondence management, and the architectural rigor needed to ship as a desktop product.

No existing open-source project focuses on Ausbildung specifically — generic job search tools (PBP, Zugzwang, AI-JobFinder, job-hunter) miss the dedicated Ausbildung filters, DIN 5008 formatting, and the safety requirements of a tool used by minors.

## Solution

A desktop application (Electron + React frontend, Python backend via FastAPI local server) that automates the full Ausbildung application pipeline:

1. **Scrape** Opportunities from three Sources (Arbeitsagentur REST API, Stepstone `__NEXT_DATA__` extraction, Ausbildung.de HTML scraping)
2. **Score** Opportunities against a user-defined Criteria Profile using deterministic Hard Filters + LLM-evaluated Soft Scores
3. **Generate** DIN 5008–formatted Cover Letters via AI (LiteLLM with Gemini/OpenRouter/Groq fallback chain)
4. **Render** Cover Letters to PDF using Typst
5. **Send** applications via Gmail API with anti-lockdown throttling
6. **Track** Application status through a full lifecycle (Sent → No Response → Replied → Interview → Rejected/Offer/Withdrawn)
7. **Follow up** automatically with draft-and-approve Correspondence at configurable cadences

The user reviews, edits, and explicitly approves every outbound message before it is sent. **No auto-send, ever.**

Revenue model: freemium with monthly subscription. Free tier has usage caps; paid tier is unlimited.

---

## User Stories

### Scraping & Discovery

1. As an Ausbildung seeker, I want to search for Fachinformatiker apprenticeships within 50 km of Berlin so that I only see geographically relevant Opportunities
2. As an Ausbildung seeker, I want to filter Opportunities by my Schulabschluss level (Realschulabschluss) so that I don't waste time on positions I'm ineligible for
3. As an Ausbildung seeker, I want to see results from Arbeitsagentur, Stepstone, and Ausbildung.de in one unified view so that I don't have to check each board separately
4. As an Ausbildung seeker, I want to see the health status of each Source (ok/timeout/error) so that I know which boards are currently working
5. As an Ausbildung seeker, I want to see deduplicated Opportunities across Sources so that I don't see the same posting from Arbeitsagentur and Stepstone
6. As an Ausbildung seeker, I want to see when each Opportunity was last scraped so that I know how fresh the data is
7. As an Ausbildung seeker, I want to see a loading indicator and progress while scraping runs so that I know the system is working

### Criteria & Scoring

8. As an Ausbildung seeker, I want to save multiple Criteria Profiles (e.g., "Berlin IT" vs. "Munich Mechanics") so that I can search for different types of Ausbildung
9. As an Ausbildung seeker, I want to set hard filters (city radius, salary minimum, Führerschein requirement, Schulabschluss level) that eliminate non-matching Opportunities so that I only see viable options
10. As an Ausbildung seeker, I want Opportunities scored against my preferences (desired industries, salary minimum, Führerschein status) so that the best matches surface first
11. As an Ausbildung seeker, I want to see why each Opportunity scored the way it did (which Hard Filters passed/failed, what the LLM said) so that I can trust the algorithm
12. As an Ausbildung seeker, I want to manually override a Match Score and leave notes so that I can correct the algorithm when I know better
13. As an Ausbildung seeker, I want my Criteria Profile changes to only affect future scrapes, not re-score existing Opportunities so that my score history remains stable

### Cover Letter Generation

14. As an Ausbildung seeker, I want a personalized DIN 5008 Cover Letter generated in German for each Opportunity I select so that I don't have to write each one from scratch
15. As an Ausbildung seeker, I want to see the generated Cover Letter side-by-side with the Opportunity details and my profile so that I can verify it's accurate before approving
16. As an Ausbildung seeker, I want to edit the generated Cover Letter in-app before approving so that I can fix mistakes or add personal touches
17. As an Ausbildung seeker, I want to see every version of my Cover Letter (original generation, each edit, final approved version) so that I can track what changed
18. As an Ausbildung seeker, I want my Cover Letter rendered as a DIN 5008–compliant PDF with proper margins, address block placement, and folding marks so that it looks professional
19. As an Ausbildung seeker, I want to upload my CV and certificates so that the AI can reference my actual qualifications in the Cover Letter
20. As an Ausbildung seeker, I want to see which AI provider generated the letter and whether it was a fallback so that I know the quality source

### Application Tracking

21. As an Ausbildung seeker, I want to mark an Opportunity as "applied" so that I track which positions I've submitted to
22. As an Ausbildung seeker, I want to see the status of every Application (Sent, No Response, Replied, Interview, Rejected, Offer, Withdrawn) so that I know where I stand
23. As an Ausbildung seeker, I want the app to classify incoming email replies by Intent (rejection, interview_invite, generic_ack, offer, unclear) so that my Application statuses update automatically
24. As an Ausbildung seeker, I want to manually update an Application's status so that I can reflect phone calls, in-person meetings, or other offline interactions
25. As an Ausbildung seeker, I want to see which Applications have been waiting for a response the longest so that I know where to focus follow-up efforts
26. As an Ausbildung seeker, I want to withdraw an Application so that I can close positions I no longer want

### Follow-up Management

27. As an Ausbildung seeker, I want a Follow-up email drafted automatically 7 days after no response so that I don't forget to follow up
28. As an Ausbildung seeker, I want to configure the Follow-up cadence per Application (override the default 7 days) so that I can be more or less aggressive for specific companies
29. As an Ausbildung seeker, I want to review and approve each Follow-up before it's sent so that I maintain control
30. As an Ausbildung seeker, I want a Thank-you email drafted after each Interview so that I can send a timely thank-you without writing it from scratch
31. As an Ausbildung seeker, I want to skip a Follow-up reminder if I've already heard back or decided not to follow up so that I'm not nagged about closed applications
32. As an Ausbildung seeker, I want to see all pending Follow-ups in one view so that I know what needs my attention today

### Email & Delivery

33. As an Ausbildung seeker, I want to connect my Gmail account via OAuth2 so that the app can send emails on my behalf
34. As an Ausbildung seeker, I want to see my Gmail connection status so that I know if sending is working
35. As an Ausbildung seeker, I want the app to throttle email sending (45s floor between sends, daily cap, warm-up ramp) so that my Gmail account doesn't suspended
36. As an Ausbildung seeker, I want to see a notification if my Gmail account is rate-limited so that I know why emails aren't going out
37. As an Ausbildung seeker, I want every send (Cover Letter, Follow-up, Thank-you, Inquiry) to require my explicit approval so that nothing goes out by accident
38. As an Ausbildung seeker, I want to see a log of every email sent and received so that I have a complete communication history

### AI & Providers

39. As an Ausbildung seeker, I want to configure my AI API key (Gemini, OpenRouter, or Groq) so that I can use the provider I prefer
40. As an Ausbildung seeker, I want the system to automatically fall back to another provider if my primary one is down so that I'm not blocked by outages
41. As an Ausbildung seeker, I want to see how much I've spent on AI generations this month so that I can manage my API costs
42. As an Ausbildung seeker, I want to regenerate a letter with a different provider so that I can compare quality

### Offline & Installation

43. As an Ausbildung seeker, I want the app to work offline for reviewing and editing (only sending requires internet) so that I can use it without a constant connection
44. As an Ausbildung seeker, I want the app installed per-user with no admin rights required so that I can install it on a school or family computer

### Subscription & Access

45. As an Ausbildung seeker, I want a free tier with limited scrapes and letters per month so that I can try the app before paying
46. As an Ausbildung seeker, I want to upgrade to a paid tier for unlimited usage so that I'm not constrained during an active job search
47. As an Ausbildung seeker, I want to cancel my subscription easily so that I'm not charged after I get hired
48. As an Ausbildung seeker, I want to see my current usage (scrapes used, letters used) so that I know when I'll hit free tier limits

### Trust & Safety

49. As an Ausbildung seeker, I want an immutable audit trail of every action (scrape, score, generate, edit, approve, send, status change) so that there's a record of what happened and when
50. As an Ausbildung seeker, I want the app to sanitize job description text before sending it to AI so that malicious content in job postings can't manipulate the system
51. As a parent of an Ausbildung seeker, I want the audit trail to prove my child approved every outbound email so that I can verify nothing was sent without their consent
52. As a developer maintaining the app, I want each Source adapter tested against saved HTML/JSON fixtures (not live APIs) so that parser changes are caught before users notice
53. As a developer maintaining the app, I want the outbound dispatcher tested independently of Gmail so that throttling and approval gating logic is verified without external dependencies

---

## Implementation Decisions

### Architecture Standard

- **Code quality**: Matt Pocock / David Beazley level — discriminated unions, branded types, generator pipelines, context managers, decorators, ABCs, pure functions, immutability by default, exhaustive pattern matching (ADR-0026)
- **Enforcement**: PR review, TypeScript compiler, pytest --strict-markers, ruff + eslint

### Architecture

- **Platform**: Electron + React frontend, Python FastAPI backend via HTTP on a random local port with a shared secret per session (ADR-0001)
- **Python distribution**: PyInstaller-frozen binary, spawned as a child process by Electron. User does not need Python installed (ADR-0001)
- **Database**: SQLite (WAL mode) via SQLAlchemy 2.0 async with Alembic migrations. Single file, zero-config, portable (ADR-0005)
- **Job queue**: Custom in-memory queue + SQLite persistence, SSE streaming to Electron (ADR-0005)

### Scraping

- **Sources**: Arbeitsagentur (REST API), Stepstone.de (Next.js `__NEXT_DATA__` extraction), Ausbildung.de (HTML scraping) (ADR-0009)
- **Libraries**: curl_cffi (TLS fingerprint impersonation) + scrapling (state extraction) (ADR-0002)
- **Adapter pattern**: Each Source has a separate adapter returning normalized Opportunity dicts through a shared adapter interface (ADR-0009)
- **Arbeitsagentur adapter**: Thin trusting adapter — public REST API with `X-API-Key: jobboerse-jobsuche`, `angebotsart=4` for Ausbildung filter, no anti-detection needed
- **Stepstone adapter**: Defensive adapter with `curl_cffi` Chrome impersonation → `__NEXT_DATA__` JSON extraction. Fixture-based testing required (ADR-0018)
- **Ausbildung.de adapter**: Defensive adapter with `curl_cffi` + HTML scraping (method TBD after Network Inspector fixture capture per ADR-0018)
- **No Playwright** for scraping or any other subsystem
- **No Indeed** — dropped due to aggressive anti-bot escalation (ADR-0009)
- **Cross-source dedup** by normalized `source_url` or (`job_title` + `company_name`) hash
- **Raw payload snapshot**: Every Opportunity stores raw scraped HTML/JSON for debugging when parsers break (ADR-0019)
- **Source health monitoring**: ok/timeout/error status per Source, surfaced in UI (ADR-0014)
- **Compliance**: ToS and robots.txt checked before building each connector (ADR-0024)

### Scoring

- **Two-stage pipeline**: Deterministic Hard Filters first, then LLM-evaluated Soft Scores on survivors (ADR-0017)
- **Geo-triage**: Location normalization and distance filtering before any LLM calls (ADR-0015)
- **Decomposed evaluation**: Deterministic rules (pass/fail) + model score (0–100) + user override (nullable), not opaque scalar (ADR-0022)
- **Hard Filters**: city radius, salary minimum, Führerschein, Schulabschluss level
- **Soft Scores**: distance, salary premium, keyword match, title similarity (configurable weights per Criteria Profile)
- **Default weights**: Must-have 0.35, skill evidence 0.25, location 0.15, preferences 0.15, recency 0.10
- **Static scoring**: Match Score stored at scoring time, never recomputed when Criteria Profile changes (ADR-0007)
- **match_evaluations table** stores rule_score, rule_details, model_score, model_explanation, user_override, user_notes, final_score

### AI Generation

- **Provider abstraction**: LiteLLM with fallback chain (Gemini → OpenRouter → Groq) (ADR-0003)
- **Circuit breaker**: N failures in window → provider cooling down → skipped (ADR-0003)
- **Provenance tracking**: Every Generation records provider, model, was_fallback, tokens, cost (ADR-0003)
- **JD sanitization**: HTML stripping, injection pattern filtering before LLM injection (ADR-0016)
- **Cost tracking**: `ai_usage` table with `cost_usd` per generation, surfaced in UI

### Cover Letter & Correspondence

- **Cover Letter**: Exactly one per Application, own entity, DIN 5008 formatted via Typst (ADR-0010). No Playwright PDF, no ReportLab
- **Correspondence**: Family of entities (Follow-up, Thank-you, Inquiry) — shared table, different generation logic per type
- **Version history**: Every generation/edit creates a new version row, not mutation (ADR-0020). Records provider, model, edit distance
- **Draft lifecycle**: generate → draft → [user reviews/edits] → approved → [system sends] → sent
- **Explicit approval**: Every outbound message requires human approval. No auto-send, ever (ADR-0023)
- **No Playwright form-filling**: Email/PDF export only. Never auto-submit to portals (ADR-0011)
- **DOCX export**: Deferred to post-MVP (ADR-0025)

### Email / Outbound Dispatcher

- **Gmail API**: OAuth2 PKCE flow, single shared Client ID, Electron owns OAuth lifecycle, Python is stateless consumer of access tokens (ADR-0004)
- **Single dispatcher**: All outbound emails pass through one throttled gateway (ADR-0012)
- **Throttling**: 45s floor + 5–18s jitter, daily cap (500 free / 2000 Workspace), 2.5min cooldown every 12 emails, 5min backoff on throttle (ADR-0012, ADR-0013)
- **Approval gating**: Dispatcher only sends emails that have been explicitly approved (ADR-0023)
- **No form-filling** — email/PDF only (ADR-0011)
- **Reply tracking**: Gmail API thread matching → LLM intent classification → user-confirmed status updates

### Status Tracking

- **Entity separation**: Opportunity (scraper output) vs Application (user action). "Not yet applied" is the absence of an Application row, not a status value (ADR-0008)
- **Status values**: Sent, No Response, Replied, Interview, Rejected, Offer, Withdrawn
- **Status History**: Immutable audit trail of every status change (who/what triggered, when, source email)
- **Semi-automatic detection**: Gmail API polls threads, LLM classifies intent, user confirms high-confidence matches

### Document Versioning

- **document_versions table** tracks every generation, edit, and approval as a new version row (ADR-0020)
- Current version = highest `version_number` for a given entity
- Records which AI provider/model generated each version, whether it was edited, edit distance from previous version

### Audit

- **audit_events table**: Append-only, immutable record of every action (ADR-0021)
- Event types: scrape_completed, scoring_completed, document_generated, document_edited, document_approved, document_sent, status_changed, follow_up_scheduled, follow_up_sent, login, subscription_changed
- Actor: user or system
- This is a **legal record** (minors' applications sent under their name), not an application log

### Source Health Monitoring

- Sources tracked as ok, timeout, or error with `last_check` timestamp (ADR-0014)
- Surfaced in UI so users see which Sources are working before they start a scrape

### Compliance

- Respect robots.txt, Terms of Service, rate limiting norms per Source (ADR-0024)
- Good-citizen delays: 0.3s Arbeitsagentur, 2–4s Stepstone/Ausbildung.de
- "We can technically bypass bot detection" is different from "we're allowed to" — flagged for legal/business review

### Revenue & Distribution

- **Freemium + subscription**: Free tier with usage caps, paid tier unlimited (ADR-0006)
- **Distribution**: electron-builder + auto-updater via GitHub Releases (ADR-0001)
- **Code signing**: Required for Windows SmartScreen trust (ADR-0001)
- **Per-user install**: %LOCALAPPDATA%, no admin required (ADR-0001)

---

## Testing Decisions

Testing should verify external behavior through the two primary seams, not implementation details.

### Seam 1: Scraper Adapter (Ingestion Boundary)

The Scraper Adapter seam is the highest boundary for the ingestion pipeline. Each Source adapter receives raw HTML/JSON (from fixtures in tests, from the network in production) and returns normalized Opportunity dicts.

**What makes a good test here:** Assert that a fixture HTML file parses into the expected Opportunity fields (title, company, city, salary_min, salary_max, source_url, etc.). Assert dedup key uniqueness. Assert that missing or malformed fields produce graceful errors, not crashes. The test exercises the real parser code through its public interface — no mocking internals.

**Tests**:
- Fixture contract tests: every adapter produces the same Opportunity schema — canonical URL, source ID, posted_at, location, title, description_html, contact_email or apply_url
- Parser correctness: fixture HTML → extract JSON → normalize to Opportunity fields
- Deduplication: same posting from two Sources produces one Opportunity
- Error handling: malformed HTML, missing fields, empty results
- Rate limiting: inter-request delays respected
- Cloudflare detection: blocked responses detected and handled

**Prior art**: ADR-0018 mandates fixture capture before code. Arbeitsagentur API response shape is already documented and confirmed. Stepstone and Ausbildung.de fixtures must be captured from Network Inspector before implementation.

**Not tested at this seam**: Scoring logic, letter generation, email sending (those are internal to the pipeline)

### Seam 2: Outbound Dispatcher (Send Boundary)

The Outbound Dispatcher seam is the highest boundary for the send pipeline. It receives approved email payloads and produces send events + audit log entries.

**What makes a good test here:** Assert that the dispatcher enforces 45s floor between sends. Assert that unapproved emails are rejected. Assert that 429 responses trigger cooldown. Assert that audit events are created for every send attempt. Assert send ordering and retry behavior. The test drives the dispatcher through its public interface with mocked Gmail API responses — no real emails sent.

**Tests**:
- Throttling: 45s floor enforced between sends
- Approval gating: email without approval event is rejected
- Send ordering: emails sent in approval order, not batch order
- Retry behavior: transient failures retried with backoff, permanent failures logged
- Audit logging: every send creates an `audit_events` row
- Idempotency: same email sent twice produces one send, not two

**Prior art**: Zugzwang's Gmail Anti-Lockdown logic (45s floor, jitter, micro-batch cooldowns) is the reference implementation.

**Not tested at this seam**: Gmail OAuth flow, letter generation, status tracking (those are internal to the pipeline)

### Additional Testable Modules (Internal)

- **Scoring engine**: Assert Hard Filters eliminate correctly, Soft Scores weight correctly, user overrides take effect. Test against synthetic Opportunity data — no live API needed.
- **Document generator**: Assert Typst template renders valid PDF. Assert version history tracks generations and edits.
- **Status tracker**: Assert state machine transitions are valid (e.g., can't go from Sent directly to Offer). Assert Status History records are created. Uses in-memory SQLite.

### Test Pyramid

- **Base**: Unit tests (scoring, letter gen, email parsing, template rendering) — fast, most count, run on every save
- **Middle**: Integration tests (API endpoints + real SQLite, OAuth mocked at HTTP boundary, scraper fixtures) — fewer, still fast
- **Top**: 3–5 E2E tests (critical journeys: scrape → score → generate → approve → send) — run pre-release only

---

## Out of Scope

- **Indeed.de scraping** — Dropped due to aggressive anti-bot escalation (ADR-0009)
- **Playwright** — Excluded from all subsystems: scraping, PDF generation, form-filling (ADR-0011)
- **Form-filling** — No browser automation for job application portals; email/PDF only
- **DOCX export** — Post-MVP, not in initial release (ADR-0025)
- **Mobile app** — Desktop only (Electron)
- **Multi-user / shared server** — Single-user desktop app
- **PostgreSQL/Docker/server deployment** — Desktop-only, per-user install
- **MCP-server architecture** — Wrong audience (Ausbildung seekers won't install Claude Desktop)
- **Local Ollama-first** — Revenue model depends on hosted API costs per tier
- **RAG-augmented scoring** — v2 sophistication, adds vector store dependency
- **Chancenkarte/visa eligibility analysis** — Different legal domain, different user
- **ATS platform discovery** — Generic tech-job feature, not Ausbildung-specific
- **CAPTCHA handoff** — Only relevant with Playwright, which is off the table
- **CV/resume generation** — The app generates Cover Letters and Correspondence only
- **Recomputing existing Match Scores** when Criteria Profile changes — new profile affects future scrapes only
- **AGPL-licensed code reuse** — Treat as read-only inspiration, never copy-paste

---

## Further Notes

### Migration from v1

The existing projet/ codebase is a working v1 prototype. v2 replaces the architecture entirely:

| Component | v1 (projet/) | v2 (this spec) |
|-----------|-------------|----------------|
| Scraping | Playwright (Arbeitsagentur only) | curl_cffi + scrapling (3 Sources) |
| PDF | ReportLab | Typst |
| Email | SMTP with app passwords | Gmail API (OAuth2) |
| Scoring | None | 3-layer decomposition |
| Status tracking | Flat status field | Full state machine + history |
| Correspondence | None | Cover Letter + Follow-up + Thank-you + Inquiry |
| Audit | None | Immutable audit_events table |
| Domain model | Flat ApplicationHistory | Opportunity → Application → Cover Letter → Correspondence |

### Process Gate (ADR-0018)

No scraper code for Stepstone or Ausbildung.de may be written until raw HTML fixtures have been captured from the browser's Network Inspector and saved to `docs/fixtures/{source}/`. Arbeitsagentur is exempt (API is confirmed).

### Compliance Flag (ADR-0024)

ToS and robots.txt for each source must be checked before building connectors. This is flagged for legal/business review, not resolved in code. "We can technically bypass bot detection" is different from "we're allowed to."

### Build Priority

| Phase | What | Unblocks |
|-------|------|----------|
| P0 | Project scaffolding (Electron + React + FastAPI + PyInstaller) | Everything |
| P1 | SQLite schema + migrations (Alembic) | All data operations |
| P2 | Arbeitsagentur scraper (curl_cffi → REST API) | First source working |
| P3 | Scoring engine (hard filters + soft ranking) | Core value prop |
| P4 | Status tracking (applications + status_history + state machine) | "The actual hard part" |
| P5 | AI letter generation (LiteLLM, single provider first) | User-facing feature |
| P6 | Gmail OAuth2 flow (Electron PKCE + safeStorage) | Email sending |
| P7 | Letter approval UI (side-by-side editor) | End-to-end flow |
| P8 | Email send pipeline (Gmail API) | First real send |
| P9 | Stepstone + Ausbildung.de scrapers (requires fixtures) | More sources |
| P10 | Reply tracking + email classification | Follow-up depends on this |
| P11 | Follow-up draft-and-approve | Late-stage feature |
| P12 | Subscription + licensing | Revenue layer |
| P13 | Auto-updater + code signing | Distribution |
| P14 | Scheduled scraping (APScheduler) | Additive, not core |

### ADR Registry

25 ADRs in `docs/adr/` covering every hard-to-reverse decision. Full list in `docs/grilling-session-001.md`.

### Domain Glossary

40+ terms in `CONTEXT.md` covering all entities, statuses, and concepts. All code, tests, and documentation must use the terms defined there — no synonyms. Every future session reads this first.
