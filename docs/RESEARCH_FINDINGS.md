# Competitive Landscape: German Job Application Automation

Research conducted: 2026-08-27. Covers open-source projects, scraping libraries, commercial products, and architectural patterns relevant to the Ausbildung Automator premise.

---

## 1. Direct Competitors (Open-Source Full-Stack Applications)

### 1.1 PBP — Persönliches Bewerbungs-Portal
- **URL**: https://github.com/MadGapun/PBP
- **Tech Stack**: Python 3.11+, SQLite (WAL), Claude Desktop (MCP), 179+ MCP tools
- **What it does**: End-to-end Bewerbungs-Assistent for DACH market. Job search across 35 sources (~6 reliable: Bundesagentur, Hays, Greenhouse, Arbeitnow, JobSpy-Indeed), application tracking, Anschreiben/Lebenslauf generation via Claude, interview prep, email import, calendar integration, follow-up management.
- **Maturity**: **Most mature competitor**. v1.7.6 stable (June 2026), 2199 tests, schema v48+, active development with 100+ beta iterations. 35 configured sources with health-check dashboards.
- **Architectural Lessons**:
  - MCP (Model Context Protocol) approach: Claude Desktop is the AI brain, PBP provides the tools/data via MCP server. Clever separation — no LLM API key management for users.
  - Source health monitoring: Sources marked as `ok`/`timeout`/`error` with visual dashboard indicators. Chrome Extension workaround for broken sources.
  - Bundesagentur uses unofficial REST API (`rest.arbeitsagentur.de/jobboerse/jobsuche-service/pc/v4/jobs`) with public API key `jobboerse-jobsuche`. Retry logic needed (503 DNS cache overflow is transient).
  - Guided wizard flow: Profile → Keywords → First Search → Results preview.
  - SQLite WAL mode for concurrent reads.
  - ZIP export per application (bericht.html, stelle.html, notizen.md, termine.ics, mails.md, dokumente/).
  - Gmail Anti-Lockdown Protection: 45s velocity floor, randomized jitter, micro-batch cooldowns.
- **What they got wrong / we can do better**:
  - Depends on Claude Desktop — requires user to install a separate app. Our Electron app is self-contained.
  - No standalone GUI for non-Claude users (they claim "works without AI" but core value needs Claude).
  - Sources marked as unreliable (only ~6 of 35 work). No scrapling/curl_cffi usage — relies on Playwright which is slow.
  - No dedicated Ausbildung focus (just generic job search).
  - No DIN 5008 PDF generation with proper formatting.

### 1.2 Zugzwang
- **URL**: https://github.com/whbexc/Zugzwang
- **Tech Stack**: Python 3.11+, PySide6, PyQt-Fluent-Widgets, Playwright, SQLite, openpyxl, httpx
- **What it does**: Cross-platform desktop app for lead generation and outreach. Scrapes Arbeitsagentur, Ausbildung.de, Aubi-Plus, Azubiyo, Google Maps, Das Örtliche. Playwright-based browser automation with CAPTCHA handoff. Generates Anschreiben, sends via SMTP with Gmail-safe throttling.
- **Maturity**: v1.1.0 Beta5.1, 7 stars, 2 forks. Created March 2026. Active but early.
- **Architectural Lessons**:
  - **PySide6 desktop app** — closest to our Electron approach (native desktop feel).
  - **Source-specific scraper modules**: Each job board has its own scraper class with background orchestration.
  - **CAPTCHA handoff flow**: When CAPTCHA detected, pauses for human intervention. Smart pragmatic approach.
  - **Gmail Anti-Lockdown Protection**: 45s velocity floor, randomized jitter (+5-18s), 2.5-minute micro-batch cooldowns every 12 emails, 5-minute backoff on throttling.
  - **Smart Decision-Maker NLP Extraction**: Detects HR names from German role titles (Pflegedienstleitung, Ansprechpartner für Bewerbungen).
  - **Ausbildung-specific scrapers**: Ausbildung.de with infinite scroll, Azubiyo, Aubi-Plus.
  - **Anschreiben personalization** per lead.
  - **Auto-cleanup of sent PDFs** to optimize disk.
- **What they got wrong / we can do better**:
  - Beta quality — not production-ready.
  - PySide6 UI is less polished than Electron could be.
  - No application tracking/pipeline management (it's outreach-focused).
  - No LLM scoring — just scrape + send.
  - Limited to SMTP sending, no form-filling.

### 1.3 AI-JobFinder
- **URL**: https://github.com/chicagoist/AI-JobFinder
- **Tech Stack**: Python 3.10+, Playwright, Gemini/OpenRouter LLM, ReportLab (PDF), SQLite
- **What it does**: CLI tool that searches Indeed/LinkedIn, scores jobs with LLM (Gemini), generates DIN 5008 Anschreiben as PDF, submits via email or Playwright form-filling. 10-step pipeline: URL acquisition → fetch → extract → validate → score → cover letter → email → form fill → fallback.
- **Maturity**: Active, well-documented. Supports Indeed and LinkedIn. StepStone/Monster/Xing planned.
- **Architectural Lessons**:
  - **10-step deterministic pipeline** — each vacancy goes through stages sequentially. Clean architecture.
  - **LLM fallback chain**: Gemini → OpenRouter → regional Gemini endpoints. Automatic key rotation on 429/ResourceExhausted.
  - **DIN 5008 cover letter PDF** via ReportLab.
  - **Form filler** matches fields by German keywords: `name`, `vorname`, `nachname`, `email`, `telefon`, `strasse`, `plz`, `stadt`, `anschreiben`, `lebenslauf`, `upload`, `file`, `bewerbung`.
  - **Fallback email**: If form-filling fails AND no recruiter email found, sends application to user's own email as backup.
  - **CV parsing pipeline**: Filename keywords → text keywords → Gemini API classification → Gemini CV parsing.
  - **PDF → SQLite document pipeline**: Classifies uploaded docs by filename/text/Gemini.
  - **Job criteria config**: `ko_filters` (blocking), `scoring` (minimum score), `cover_letter` (mandatory skills to mention) in YAML.
- **What they got wrong / we can do better**:
  - CLI-only, no GUI. Hard for non-technical users.
  - Indeed scraping breaks frequently (anti-bot measures).
  - No StepStone support yet.
  - ReportLab PDFs look basic — no proper DIN 5008 template with logo placement.
  - No application tracking/pipeline.

### 1.4 job-hunter (ToooAir)
- **URL**: https://github.com/ToooAir/job-hunter
- **Tech Stack**: Python, SQLite, Docker, Streamlit dashboard, 16 job sources, LLM scoring (OpenAI/Mistral/local)
- **What it does**: Self-hosted pipeline: scrape 16 sources → detect/translate German JDs → RAG-augmented LLM scoring → A/B/C grading → cover letter generation (3 tones) → Streamlit dashboard for review. Semi-auto apply with browser extension.
- **Maturity**: Active, Docker-based. 16 sources including Bundesagentur REST API, Arbeitnow, Greenhouse, Lever, Workable, Personio ATS.
- **Architectural Lessons**:
  - **16 sources with content-hash deduplication** — avoids re-scoring same jobs.
  - **Geo triage**: Classifies "Remote" listings by Germany-hiring eligibility. Normalizes German locations. Excludes foreign listings before LLM scoring to cut cost.
  - **JD sanitization** before LLM injection — resists prompt injection attacks embedded in job postings.
  - **RAG-augmented scoring** against personal resume knowledge base.
  - **Chancenkarte visa compatibility analysis** — scans JD for restrictive phrases, reasons about §20a AufenthG eligibility.
  - **ATS platform classification**: Detects which ATS (Greenhouse, Lever, Ashby, Workable, Personio) each job uses.
  - **Browser extension** for form autofill (human always reviews and submits).
  - **Interval-based scheduling**: Catches up when laptop wakes from sleep.
  - **Company-level dedup gate** with daily budget.
- **What they got wrong / we can do better**:
  - Streamlit dashboard is web-based, not desktop app.
  - No direct form submission (browser extension approach is semi-auto).
  - Focused on international candidates/Chancenkarte, not Ausbildung specifically.
  - No DIN 5008 cover letter formatting.

### 1.5 job-search-pipeline (dome317)
- **URL**: https://github.com/dome317/job-search-pipeline
- **Tech Stack**: Python 3.12, SQLite, Patchright (anti-detection browser), JobSpy Docker, Claude API (Haiku), Cron
- **What it does**: 4-platform pipeline: Indeed+LinkedIn (JobSpy), StepStone (Patchright), Arbeitsagentur (REST API). Two-stage scoring (70+ keyword categories + LLM 5-dimension analysis). Career page discovery with 18+ ATS detection. CV/CL generation (HTML→PDF via Chromium). Telegram alerts.
- **Maturity**: Active, well-structured. Requires VPS (Hetzner €4.50/month).
- **Architectural Lessons**:
  - **Two-stage scoring**: Stage 1 keyword rules (fast, cheap) → Stage 2 LLM analysis (expensive). Only top candidates reach LLM.
  - **Career page discovery**: 3-layer strategy (DB cross-ref, StepStone redirect, website probing). Detects Workday, Greenhouse, etc.
  - **4 CV variants** (AI-heavy, technical, product, operations) + bilingual (EN/DE).
  - **Patchright** for anti-detection browser automation (better than plain Playwright).
  - **Telegram delivery** with ZIP archives.
- **What they got wrong / we can do better**:
  - No GUI — browser-based dashboard only.
  - Requires always-on server.
  - No application form-filling.
  - Claude API dependency (cost).

### 1.6 Applire
- **URL**: https://github.com/Applire/Applire
- **Tech Stack**: PostgreSQL 16, Docker, Playwright/Chromium, MCP server, TypeScript
- **What it does**: Agent-ready job application tool for Europe (DACH-native first). CV tailoring, gap analysis via interactive interview, ATS-optimized PDF generation (CSS themes), cover letter generation, application pipeline tracking, truthfulness auditing.
- **Maturity**: v0.39.0-beta. 1911 tests passed. MIT licensed. Active development.
- **Architectural Lessons**:
  - **MCP-first design**: 30+ MCP tools for agent orchestration. Flow orchestrator guides through correct sequence.
  - **Dual resume**: `resume_ats.pdf` (single-column ATS-friendly) + `resume_design.pdf` (2-column visual design with photo).
  - **Cultural adaptation**: Auto-detects German/Austrian/Swiss CV conventions. Converts international CV → German Lebenslauf.
  - **Truthfulness Oracle**: Per-claim truthfulness audit for generated documents.
  - **Stateful sessions**: Agents can pause/resume via `flow_id`.
  - **GDPR compliance**: Retention worker for TTL enforcement.
  - **Submission bundling**: Packages CVs + Anschreiben + certificates into drag-and-drop folder.
- **What they got wrong / we can do better**:
  - No job scraping — only document generation.
  - PostgreSQL dependency (heavy for desktop app).
  - No SMTP sending or form-filling.
  - Beta quality, hosted demo paused.

### 1.7 CareerForge
- **URL**: https://github.com/cerint/CareerForge
- **Tech Stack**: Python, Trafilatura, Typst (resume generation), python-jobspy
- **What it does**: Local, zero-cost, privacy-first AI job search engine. Multi-platform scraper, URL text extractor, dual Typst resume generator (ATS + design), submission bundling, STAR interview simulator, Markdown Kanban tracker.
- **Maturity**: 0 stars, new (August 2026). Zero dependencies beyond Python.
- **Architectural Lessons**:
  - **Typst for resume generation** — modern alternative to LaTeX/ReportLab, produces clean PDFs.
  - **Dual ATS + modern design** resumes.
  - **Trafilatura** for stripping boilerplate from job URLs.
  - **Agent-ready**: Works with Claude Code, Gemini, Codex.
- **What they got wrong / we can do better**:
  - Very new, unproven.
  - No application tracking or form-filling.
  - No SMTP/email integration.

### 1.8 fastcareer
- **URL**: https://github.com/Asaf128/fastcareer
- **Tech Stack**: Next.js 16, TypeScript, Tailwind CSS v4, Supabase, Google Gemini via Vertex AI, Stripe, Upstash Redis, Vercel
- **What it does**: KI-gestützter Bewerbungs-Assistent. Searches Bundesagentur, generates job summaries, match scores, DIN-Brief-PDF cover letters, application pipeline.
- **Maturity**: Production on Vercel. Freemium with credit system (Stripe).
- **Architectural Lessons**:
  - **Supabase for auth + database + storage** — fast to build.
  - **Credit-based monetization** — pay per generation.
  - **DIN-Brief-PDF generation** — proper German letter format.
  - **Autocomplete for Berufe/Orte** from Arbeitsagentur data.
- **What they got wrong / we can do better**:
  - Web-only, not desktop app.
  - Depends on Vercel + Supabase (not self-hostable easily).
  - No form-filling or SMTP sending.
  - No application tracking beyond basic pipeline.

### 1.9 Job Letter Builder (mm-jlb)
- **URL**: https://github.com/mleem97/mm-jlb
- **Tech Stack**: Next.js 16, React 19, shadcn/ui, Zustand 5, Dexie/IndexedDB, @react-pdf/renderer, Vercel AI SDK, Nodemailer, PWA (Serwist), Docker
- **What it does**: Datenschutzfreundlicher Bewerbungs-Builder. 10-step assistant for personal data, experience, education, skills, projects, Anschreiben, layout, attachments, export. Local browser storage, no server database. PDF/ZIP/JSON/iCal export. LinkedIn/XING/CSV import. Bewerbungstracker.
- **Maturity**: Docker-deployable. i18n (DE/EN/FR). PWA with offline support.
- **Architectural Lessons**:
  - **Browser-first data storage** (localStorage + IndexedDB) — zero server dependency for data.
  - **@react-pdf/renderer** for PDF generation in-browser.
  - **ATS Score, Job Match, Tonalitätsprüfung** built-in.
  - **Multiple AI providers**: OpenAI, Anthropic, Gemini, Ollama, Perplexity, Kimi.
  - **Multi-language UI** (DE/EN/FR).
- **What they got wrong / we can do better**:
  - No job scraping — manual entry only.
  - No SMTP sending or form-filling.
  - Next.js PWA, not native desktop.

---

## 2. Scraping Libraries & Tools

### 2.1 Scrapling
- **URL**: https://github.com/D4Vinci/Scrapling
- **Stars**: 76,643 (very popular)
- **What it does**: Adaptive web scraping framework. Anti-bot bypass (Cloudflare Turnstile), adaptive element relocation after site changes, concurrent crawling with auto-throttle, multi-session support (HTTP + stealthy browser in one spider), proxy rotation.
- **Key features for us**:
  - `StealthyFetcher` bypasses Cloudflare Turnstile/Interstitial out of the box.
  - `Fetcher` with TLS fingerprint impersonation (similar to curl_cffi).
  - Adaptive scraping: elements relocate when sites change — reduces maintenance.
  - Spider framework: pause/resume, per-domain throttling, auto-backoff.
- **Relevance**: Could replace Playwright for StepStone scraping (which has anti-bot). The adaptive element relocation would reduce scraper maintenance when sites change layouts.

### 2.2 curl_cffi
- **URL**: https://github.com/lexiforest/curl_cffi
- **Stars**: Popular Python HTTP client
- **What it does**: Python binding for curl-impersonate. Impersonates browser TLS/JA3/HTTP2 fingerprints. Much faster than requests/httpx. Supports HTTP/2, HTTP/3, WebSockets, asyncio.
- **Key features for us**:
  - `requests.get(url, impersonate="chrome")` — drops in as requests replacement.
  - Bypasses TLS fingerprint-based bot detection.
  - Faster than Playwright for simple page fetching.
- **Relevance**: Use for Arbeitsagentur REST API calls and simple page fetches where full browser rendering isn't needed. Combine with Scrapling for anti-bot sites.

### 2.3 python-jobspy (Bunsly/JobSpy)
- **URL**: https://github.com/speedyapply/jobspy
- **What it does**: Unified scraping library for LinkedIn, Indeed, Glassdoor, Google, ZipRecruiter, Bayt, Naukri, Bdjobs. Returns Pandas DataFrame. Proxy support.
- **Key features for us**:
  - `pip install python-jobspy` — one-line installation.
  - `country_indeed='Germany'` for German Indeed.
  - Used by PBP, job-hunter, job-search-pipeline, CareerForge.
- **Limitations**: No StepStone support. Indeed Germany may break. No Arbeitsagentur support.
- **Relevance**: Use as baseline scraper for Indeed/LinkedIn, but we need custom scrapers for StepStone and Arbeitsagentur.

### 2.4 Arbeitsagentur API Client (bundesAPI)
- **URL**: https://github.com/bundesAPI/jobsuche-api
- **What it does**: Python client for Arbeitsagentur Jobsuche API (unofficial but widely used).
- **Key info**:
  - Endpoint: `https://rest.arbeitsagentur.de/jobboerse/jobsuche-service/pc/v4/jobs`
  - Auth: Header `X-API-Key: jobboerse-jobsuche` (public, shared by all frontends)
  - Params: `was` (keyword), `wo` (location), `umkreis` (radius), `page`, `size` (max 100)
  - Detail: `/pc/v4/jobdetails/{base64(refnr)}`
  - Known issues: 503 DNS cache overflow (transient, retry needed), case-sensitive employer search, refnr must be base64-encoded.
- **Relevance**: Primary source for Ausbildung listings (official German job board). Use the public REST API directly.

### 2.5 StepStone Scrapers (Apify actors)
- **logiover/stepstone-de-jobs-scraper**: Structured StepStone.de scraping, multiple keyword+city searches, salary parsing, CSV/JSON/Excel export.
- **khadinakbar/stepstone-jobs-scraper**: MCP-ready, HTTP-only, parses German salary strings, full job descriptions from structured data.
- **BlackFalconData-org/stepstone-scraper**: 17 StepStone portals, incremental mode, ML-predicted salary.
- **Key info**: StepStone has no public API. These are unofficial alternatives running on Apify platform. We'd need our own scraper using Scrapling or curl_cffi for self-hosted solution.

---

## 3. Commercial Products

### 3.1 ApplyMe.ai
- **URL**: https://applyme.ai (Berlin-based)
- **What it does**: AI matches users with 3M+ jobs, generates tailored resumes and cover letters.
- **Relevance**: Direct competitor but SaaS-only, no desktop app, no German-specific features.

### 3.2 MatchVerse
- **URL**: Germany-based
- **What it does**: Upload resume → AI finds relevant jobs → auto-tailors resume → generates cover letters.
- **Relevance**: Similar premise but no application tracking, no form-filling.

### 3.3 ApplyAll
- **URL**: https://www.applyall.com
- **What it does**: Human+AI service. Finds 100-200 jobs, real humans verify and fill out applications. Interview guarantee. $0.003/job on Apify-like model.
- **Relevance**: Premium service, not self-hosted. Shows market demand for this exact problem.

### 3.4 BewerbungsschreibenAI (XIX.AI)
- **URL**: https://xix.ai/tool/bewerbungsschreibenai.html
- **What it does**: Cover letter generator for German-speaking job seekers. Templates for different industries. German/English support.
- **Relevance**: Cover letter generation is a standalone product — confirms demand.

### 3.5 Auto-Bewerber (Commercial)
- **URL**: LinkedIn post (2025-09-22)
- **What it does**: Scrapes Ausbildung offers, filters by profession/location/radius, extracts company info, auto-fills forms, 300+ applications/day. Commercial product with 3-day trial.
- **Relevance**: **Direct commercial competitor** for Ausbildung automation. Shows there's paying demand. Their pitch: "apply to 300+ offers per day." Our advantage: free/open-source + AI scoring.

---

## 4. Specialized Projects

### 4.1 career-ops (santifer)
- **URL**: https://github.com/santifer/career-ops
- **What it does**: CLI-unabhängiges Kommandozentrale für Jobsuche. Works with Claude Code/Gemini/Codex. Portal scanner (45+ companies), ATS-PDF generation, Anschreiben generator, batch processing, Dashboard TUI.
- **Architecture**: Skills-based (`AGENTS.md` + CLI wrapper). Go-based TUI dashboard. Markdown tables + YAML config.
- **Relevance**: Interesting skill-based architecture for AI-CLI integration.

### 4.2 PBP Bundesagentur Scraper Fix (Issue #489)
- **Key learnings**:
  - Unofficial API at `rest.arbeitsagentur.de/jobboerse/jobsuche-service/pc/v4/jobs` with `X-API-Key: jobboerse-jobsuche`
  - 503 errors are transient — retry with exponential backoff (3 attempts, 2s/4s/8s)
  - User-Agent should mimic Arbeitsagentur iOS app
  - Detail endpoints may 404 even if job appears in search
  - Issue resolved in PBP v1.6.0-beta.4

---

## 5. Architectural Patterns & Key Takeaways

### Scraping Strategy (What to Use)
| Source | Method | Library |
|--------|--------|---------|
| Arbeitsagentur | REST API (public key) | `requests` / `curl_cffi` |
| StepStone | HTML scraping (anti-bot) | `Scrapling` StealthyFetcher |
| Indeed Germany | HTML scraping | `JobSpy` or `Scrapling` |
| Ausbildung.de | HTML scraping (infinite scroll) | `Scrapling` DynamicFetcher |
| Azubiyo | HTML scraping | `Scrapling` |
| Aubi-Plus | HTML scraping | `Scrapling` |

### Scoring Strategy (From best projects)
1. **Keyword filter** (fast, free): KO-filters eliminate obvious mismatches before any LLM call.
2. **Geographic filter**: Radius-based with proper German location normalization.
3. **LLM scoring** (expensive): Only for candidates that pass filters. Use Gemini Flash (free tier: 60 req/min).
4. **RAG augmentation**: Score against user's actual resume content, not just profile keywords.

### Cover Letter Generation (DIN 5008)
- ReportLab (AI-JobFinder) produces basic PDFs.
- Typst (CareerForge) produces clean, modern PDFs — **recommended**.
- @react-pdf/renderer (Job Letter Builder) works in browser.
- HTML→PDF via Playwright/Chromium (job-search-pipeline) — **most flexible** for DIN 5008 formatting.
- **Our approach**: HTML template → Playwright PDF rendering. Allows precise DIN 5008 control, logo placement, proper typography.

### Application Tracking
- PBP: SQLite with 10-tab dashboard (most complete).
- job-hunter: Streamlit dashboard with status pipeline.
- Applire: Application pipeline with CRUD + timeline.
- **Our approach**: SQLite with Electron-native UI (faster than Streamlit, prettier than PySide6).

### Form Filling
- AI-JobFinder: Keyword-based field matching (most practical approach).
- Auto-Bewerber: Claims 300+ applications/day with form-filling.
- Zugzwang: Playwright-based with CAPTCHA handoff.
- **Our approach**: Playwright with German field-name dictionary + LLM fallback for unknown fields.

### SMTP Sending
- Zugzwang: Gmail Anti-Lockdown (45s floor, jitter, micro-batches). **Best reference implementation**.
- PBP: Similar throttling patterns.
- **Our approach**: Copy Zugzwang's anti-lockdown logic. Add BCC to user's own email for audit trail.

---

## 6. Gap Analysis: What Nobody Does Well

| Feature | PBP | Zugzwang | AI-JobFinder | job-hunter | **Our Target** |
|---------|-----|----------|--------------|------------|----------------|
| Desktop app (Electron) | No (PySide6) | Yes (PySide6) | No (CLI) | No (Web) | **Yes** |
| Ausbildung focus | Partial | Yes | No | No | **Yes (dedicated)** |
| DIN 5008 cover letters | Via Claude | Basic | ReportLab | Text | **HTML→PDF** |
| Multi-source scraping | 35 (6 work) | 6+ | 2 | 16 | **6 core + expandable** |
| LLM scoring | Via Claude | None | Gemini | Multi-LLM | **Gemini (free)** |
| Application tracking | Yes | No | No | Dashboard | **Full pipeline** |
| Form filling | No | SMTP only | Playwright | Extension | **Playwright** |
| SMTP sending | No | Yes (throttled) | Yes | No | **Yes (throttled)** |
| Offline/desktop-first | Partial | Yes | Yes | No | **Yes** |
| No API key required | No (Claude needed) | Yes | No (Gemini) | No | **Yes (Gemini free tier)** |

---

## 7. Recommendations for Ausbildung Automator

1. **Electron app** with Python backend (scraping engine). Frontend in React/TypeScript. This gives us the best of both worlds: native desktop feel + Python scraping ecosystem.

2. **Use Scrapling** for StepStone/Ausbildung.de scraping (anti-bypass built-in). Use `curl_cffi` for Arbeitsagentur REST API (fast, no browser needed). Use `python-jobspy` as fallback for Indeed.

3. **Gemini Flash** for scoring and cover letter generation (free tier is generous). Fallback chain: Gemini → OpenRouter → local Ollama.

4. **DIN 5008 HTML template** → Playwright PDF rendering for cover letters. Store templates as .html files users can customize.

5. **SQLite (WAL)** for all data — opportunities, applications, contacts, correspondence. Single file, portable, zero-config.

6. **Zugzwang's Gmail Anti-Lockdown** logic is the gold standard for SMTP sending. Port their throttling engine.

7. **AI-JobFinder's 10-step pipeline** is the best architecture reference. Adapt their deterministic pipeline with our source-specific scrapers.

8. **PBP's source health monitoring** pattern is essential. Show users which sources are working.

9. **job-hunter's geo-triage** (classify remote listings, normalize German locations) saves LLM costs significantly.

10. **No existing project focuses on Ausbildung specifically** — this is our differentiator. Dedicated scrapers for Ausbildung.de, Aubi-Plus, Azubiyo, Bundesagentur (Ausbildung filter).
