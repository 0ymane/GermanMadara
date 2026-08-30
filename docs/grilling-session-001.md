# Grilling Session 001 — Ausbildung Automator v2

**Date:** 2026-08-27
**Skill:** grilling
**Outcome:** Full architecture resolved, all decisions made

---

## Round 1 — The Root of the Tree

### Q1: What is this product?
**Answer:** Job Application Automator for the German market.

### Q2: Who is the target user?
**Answer:** German Ausbildung seekers (16-19 year olds).

### Q3: What are the data sources?
**Answer:** Arbeitsagentur (proven) + Stepstone.de + Indeed.de.

### Q4: Desktop app or web app?
**Answer:** Desktop app — Electron + React with Python process using scrapling and curl_ffi. User explicitly rejected Playwright.

### Q5: What is the MVP?
**Answer:** Scrape 5 opportunities, score them, log them, personalize letter, send with email rotation and follow-up.

---

## Round 2 — Architecture & Technical Decisions

### Q1: Electron ↔ Python IPC
**Answer:** FastAPI local server, random port + shared secret.

### Q2: Scraping stack
**Answer:** scrapling + curl_ffi. No Playwright.

### Q3: Scoring model
**Answer:** User criteria tab → static profile → binary hard filters + weighted soft ranking.

### Q4: AI providers
**Answer:** Multi-provider via LiteLLM (Gemini, OpenRouter, Groq).

### Q5: Email strategy
**Answer:** Google Workspace (Gmail API via OAuth2 PKCE).

### Q6: Follow-up model
**Answer:** Status tracking as core. Draft-and-approve follow-ups at 7 days (configurable, per-application override).

---

## Round 3 — The Hard Parts

### Q1: Gmail integration
**Answer:** gmail.send + gmail.readonly scopes. Single shared Client ID. Electron owns OAuth lifecycle.

### Q2: Local server auth
**Answer:** Random port + shared secret per session.

### Q3: Criteria schema
**Answer:** Structured fields including Führerschein, Schulabschluss, Berufsschule model, Branche, Vorpraktikum, contract length, remote tolerance, deadline cutoff.

### Q4: Database schema
**Answer:** 8 core tables + scrape_jobs, users, usage_limits.

### Q5: AI architecture
**Answer:** LiteLLM with fallback chain, circuit breaker, cost tracking, provenance.

### Q6: Letter approval
**Answer:** In-app side-by-side editor (job + profile + editable letter) → explicit "Approve & Send".

---

## Round 4 — Build & Deploy

### Q1: Lifecycle
**Answer:** Electron spawns PyInstaller-frozen Python as child process.

### Q2: Scraping flow
**Answer:** Arbeitsagentur via curl_cffi (REST API). Stepstone/Indeed via curl_cffi + scrapling (state extraction).

### Q3: Job queue
**Answer:** Custom in-memory queue + SQLite persistence. APScheduler layered on top later.

### Q4: Testing
**Answer:** Unit + integration pyramid with thin E2E slice.

### Q5: Distribution
**Answer:** electron-builder + auto-updater, code signed, per-user install.

### Q6: Revenue
**Answer:** Freemium + monthly subscription.

---

## Post-Grilling Refinements (Domain Modeling)

### 1. Opportunity vs Application — separated into two entities
- **Opportunity**: scraper output, one row per posting, deduplicated by source URL. Exists independently of user action.
- **Application**: exists only when user acts on an Opportunity. FK from Application to Opportunity. Most Opportunities never become Applications.
- "Not yet applied" = absence of Application row, NOT a status value.

### 2. Status values — corrected
- "None" → "No Response" (applied, heard nothing)
- "Not yet applied" is NOT a status — it's the absence of an Application row
- Application statuses: Sent → No Response → Replied → Interview → Rejected (+ Offer, Withdrawn)
- All statuses presuppose the Application exists

### 3. Letter scope — Cover Letter + Correspondence family
- **Cover Letter**: exactly one per Application, own entity, own generation logic (Opportunity + profile)
- **Correspondence**: family (follow-up, thank-you, inquiry) sharing a table but not generation logic. Each type needs different inputs (prior correspondence + interview context)

### 4. Scoring — static score, not recomputed
- Match Score stored as static field on Opportunity at scoring time
- Changes to Criteria Profile affect future scrapes only
- UI displays which profile was active when each batch was scored

### 5. Draft — status on concrete entities, not standalone
- "Draft" is a status (draft/approved/sent) on Cover Letter and Correspondence
- Cover Letter: one-per-Application
- Correspondence: many-per-Application

---

## Files Created

| File | Purpose |
|------|---------|
| `CONTEXT.md` | Domain glossary with 40+ terms |
| `docs/grilling-session-001.md` | This file — full session log |
| `docs/entity-state-diagram.md` | Entity relationships and state machine |
| `docs/adr/0001-electron-plus-pyinstaller.md` | ADR: Electron + PyInstaller |
| `docs/adr/0002-scrapling-and-curl-ffi.md` | ADR: scrapling + curl_ffi |
| `docs/adr/0003-litellm-for-ai-providers.md` | ADR: LiteLLM |
| `docs/adr/0004-gmail-api-oauth2.md` | ADR: Gmail API OAuth2 |
| `docs/adr/0005-custom-queue-plus-sqlite.md` | ADR: Custom queue + SQLite |
| `docs/adr/0006-freemium-subscription.md` | ADR: Freemium subscription |
| `docs/adr/0007-static-scoring.md` | ADR: Static scoring |
| `docs/adr/0008-application-status-design.md` | ADR: Application status design |
| `docs/adr/0026-code-architecture-standard.md` | ADR: Matt Pocock / David Beazley level code standard |
