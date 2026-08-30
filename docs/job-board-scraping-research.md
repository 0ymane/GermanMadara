# German Job Board Scraping Research

Concrete reverse-engineering findings for Arbeitsagentur, Stepstone, Indeed, and anti-detection patterns.

---

## 1. Arbeitsagentur REST API

**Difficulty: LOW — official-ish public API, no auth required**

### Endpoints

| Endpoint | URL | Method |
|---|---|---|
| **Job Search** | `https://rest.arbeitsagentur.de/jobboerse/jobsuche-service/pc/v6/jobs` | GET |
| **Job Search (App)** | `https://rest.arbeitsagentur.de/jobboerse/jobsuche-service/pc/v4/app/jobs` | GET |
| **Job Details** | `https://rest.arbeitsagentur.de/jobboerse/jobsuche-service/pc/v4/jobdetails/{base64(refnr)}` | GET |
| **Job Details (v3)** | `https://rest.arbeitsagentur.de/jobboerse/jobsuche-service/pc/v3/jobdetails/{base64(refnr)}` | GET |
| **Employer Logo** | `https://rest.arbeitsagentur.de/vermittlung/ag-darstellung-service/ct/v1/arbeitgeberlogo/{kundennummerHash}` | GET |

### Authentication

```
X-API-Key: jobboerse-jobsuche
```

This is a **public, hardcoded client ID** shipped in the Arbeitsagentur job search app. It is not a secret. No signup, no key rotation, no rate limiting documented.

### Search Parameters (GET `/pc/v6/jobs`)

| Parameter | Type | Description |
|---|---|---|
| `was` | string | Job title keywords (e.g. "Informatik") |
| `wo` | string | City/location (e.g. "Berlin") |
| `umkreis` | int | Radius in km (e.g. 25, 200) |
| `berufsfeld` | string | Job field (e.g. "Informatik") |
| `angebotsart` | int | 1=Work, 2=Self-employed, 4=Apprenticeship/Duales Studium, 34=Internship |
| `veroeffentlichtseit` | int | Days since published (0-100) |
| `page` | int | Page number (1-indexed) |
| `size` | int | Results per page (max 100) |
| `pav` | bool | Include private employment agencies |
| `zeitarbeit` | bool | Include temp work agencies |
| `befristung` | int | 1=Fixed-term, 2=Permanent (semicolon-separated for multiple) |
| `arbeitszeit` | string | vz=TZ=Full/Part, snw=Night/Weekend, ho=Homeoffice, mj=Minijob |
| `arbeitgeber` | string | Employer name (e.g. "Deutsche Bahn AG") |

### Example Request

```bash
curl -m 60 \
  -H "X-API-Key: jobboerse-jobsuche" \
  'https://rest.arbeitsagentur.de/jobboerse/jobsuche-service/pc/v6/jobs?angebotsart=4&wo=Berlin&umkreis=200&page=1&size=100'
```

### Response Shape (Search)

```json
{
  "maxErgebnisse": 1234,
  "ergebnisliste": [
    {
      "referenznummer": "10001-1002716922-S",
      "stellenangebotsTitel": "Fachinformatiker Anwendungsentwicklung",
      "firma": "Deutsche Bahn AG",
      "hauptberuf": "Informatik",
      "datumErsteVeroeffentlichung": "2026-08-01T10:00:00Z",
      "veroeffentlichungszeitraum": { "von": "2026-08-01T10:00:00Z" },
      "arbeitszeitVollzeit": true,
      "vertragsdauer": "12 Monate",
      "gehaltsspanneVon": 28000,
      "gehaltsspanneBis": 35000,
      "arbeitgeberKundennummerHash": "Z-HzVkUCLGQiQFxQSAICs302sSdB9Sp7XtgOiO4GGCA=",
      "stellenlokationen": [
        {
          "adresse": {
            "ort": "Berlin",
            "plz": "10117",
            "strasse": "Friedrichstraße 149",
            "region": "Berlin"
          }
        }
      ]
    }
  ]
}
```

### Response Shape (Details — `/pc/v4/jobdetails/{base64_refnr}`)

```json
{
  "stellenangebotsTitel": "Fachinformatiker Anwendungsentwicklung",
  "stellenangebotsBeschreibung": "<p>HTML job description...</p>",
  "referenznummer": "10001-1002716922-S",
  "arbeitgeberKundennummerHash": "Z-HzVkUCLGQiQFxQSAICs302sSdB9Sp7XtgOiO4GGCA=",
  "externeUrl": null
}
```

### Pagination Strategy

- `page` starts at 1, increments by 1
- `size` max is 100 per page
- Loop until: `len(ergebnisliste) < size` (last page) or results >= limit
- **No cursor-based pagination** — simple offset paging

### Key Fields to Extract

| Field | Path | Notes |
|---|---|---|
| Reference number | `referenznummer` | Unique ID, base64-encode for detail calls |
| Title | `stellenangebotsTitel` | |
| Company | `firma` | |
| City | `stellenlokationen[0].adresse.ort` | |
| ZIP | `stellenlokationen[0].adresse.plz` | |
| Street | `stellenlokationen[0].adresse.strasse` | Sometimes "null" string |
| First published | `datumErsteVeroeffentlichung` | ISO datetime |
| Salary range | `gehaltsspanneVon` / `gehaltsspanneBis` | Annual EUR |
| Contract type | `vertragsdauer` | e.g. "12 Monate" or "" |
| Full-time | `arbeitszeitVollzeit` | bool |
| Employer hash | `arbeitgeberKundennummerHash` | For logo fetch |
| External URL | `externeUrl` | Non-null for external postings |

### What We Can Steal

**Everything.** The entire search + detail API is public with a hardcoded key. This is the easiest source to implement — pure HTTP GET, no anti-detection needed. Use `angebotsart=4` for Ausbildung-specific searches.

**Rate limit:** Not documented, but `grundwerk/arbeitsagentur-scraper` uses 0.3s delay between pages as "good citizen" practice. The API appears to have no hard rate limit.

### Source Repos

| Repo | Stars | Notes |
|---|---|---|
| [bundesAPI/jobsuche-api](https://github.com/bundesAPI/jobsuche-api) | 151 | Full OpenAPI spec + Python client |
| [grundwerk/arbeitsagentur-scraper](https://github.com/grundwerk/arbeitsagentur-scraper) | 0 | Pure stdlib, computes `days_open` signal |
| [AbsoluteAnchor/arbeitsagentur-scraper](https://github.com/AbsoluteAnchor/arbeitsagentur-scraper) | N/A | Apify actor, production-ready |
| [dige04/arbeitsagentur-scraper](https://github.com/dige04/arbeitsagentur-scraper) | N/A | Hybrid API + Playwright, email enrichment |

---

## 2. Stepstone.de — Next.js `__NEXT_DATA__` Extraction

**Difficulty: MEDIUM — Cloudflare protected, requires TLS impersonation**

### How Stepstone Works

Stepstone is a Next.js app. All job data is embedded in a `<script id="__NEXT_DATA__">` tag as JSON. The React hydration payload contains the full search results and job details without needing to render JavaScript.

### Anti-Bot Protection

- **Cloudflare WAF** — TLS fingerprinting + JavaScript challenges
- Stepstone.de sits behind Cloudflare which inspects JA3/JA4 fingerprints
- Datacenter IPs are blocked immediately
- Residential proxies + `curl_cffi` impersonation required

### Extraction Strategy

```python
import json
import re
from curl_cffi import requests

session = requests.Session(impersonate="chrome")

# Search URL format
url = "https://www.stepstone.de/jobs/informatik/in-berlin"

resp = session.get(url)

# Extract __NEXT_DATA__ JSON
match = re.search(
    r'<script id="__NEXT_DATA__" type="application/json">(.*?)</script>',
    resp.text
)
if match:
    data = json.loads(match.group(1))
    # data["props"]["pageProps"] contains search results
```

### Pagination

Stepstone uses URL-based pagination:
```
https://www.stepstone.de/jobs/informatik/in-berlin?sort=date&page=2
```

### Known Working Approach

The [robi-369/stepstone-scraper](https://github.com/robi-369/stepstone-scraper) repo documents:
- Multi-site support: stepstone.de/.at/.be/.nl, plus CWJobs, Totaljobs, JobSite, etc.
- Uses `curl_cffi` with Chrome impersonation for TLS fingerprint bypass
- Parses `__NEXT_DATA__` for structured job data
- Outputs: jobTitle, companyName, location, jobUrl, salary, employmentType

### Output Shape (Expected from `__NEXT_DATA__`)

```json
{
  "props": {
    "pageProps": {
      "searchResults": {
        "jobList": [
          {
            "title": "Fachinformatiker",
            "company": "Tech GmbH",
            "location": "Berlin",
            "url": "https://www.stepstone.de/job/...",
            "salary": "€28,000 - €35,000",
            "employmentType": "Full-time",
            "postedDate": "2026-08-15"
          }
        ]
      }
    }
  }
}
```

### What We Can Steal

- `__NEXT_DATA__` extraction pattern (regex-based, no DOM parsing needed)
- `curl_cffi` Chrome impersonation for Cloudflare bypass
- Multi-site URL patterns for Stepstone Group portals

### Source Repos

| Repo | Stars | Notes |
|---|---|---|
| [robi-369/stepstone-scraper](https://github.com/robi-369/stepstone-scraper) | 2 | Multi-site Stepstone parser, MIT license |
| [zaidejaz/stepstone_scraper](https://github.com/zaidejaz/stepstone_scraper) | N/A | Basic CSV extraction |

### Apify Actors (Commercial)

| Actor | URL | Approach |
|---|---|---|
| jupri/stepstone-scraper | apify.com | Puppeteer-based |
| jobsapi/stepstone-jobs-search-scraper | apify.com | Residential proxy + fingerprinted browser |
| santamaria-automations/stepstone-de-scraper | apify.com | Camoufox + residential proxy |

---

## 3. Indeed.de — State Extraction from Embedded JSON

**Difficulty: HIGH — Cloudflare WAF + DataDome, aggressive rate limiting**

### Protection Layers

1. **Cloudflare WAF** — TLS fingerprinting (JA3/JA4), JavaScript challenges
2. **DataDome** — behavioral analysis, canvas fingerprinting
3. **Rate limiting** — aggressive throttling after a few dozen requests
4. **CAPTCHA walls** — triggered by unusual traffic patterns
5. **Datacenter IP blocking** — 403 from any cloud IP (verified across 30+ vectors)

### Extraction Methods (Ranked by Reliability)

#### Method 1: `window.mosaic.providerData` (Search Pages)

Indeed embeds search results in a `<script>` tag:

```python
import re
import json

def parse_search_page(html: str):
    data = re.findall(
        r'window\.mosaic\.providerData\["mosaic-provider-jobcards"\]=(\{.+?\});',
        html
    )
    if data:
        parsed = json.loads(data[0])
        return {
            "results": parsed["metaData"]["mosaicProviderJobCardsModel"]["results"],
            "meta": parsed["metaData"]["mosaicProviderJobCardsModel"]["tierSummaries"],
        }
```

**Response shape (results array):**
```json
[
  {
    "jobkey": "a1b2c3d4",
    "jobTitle": "Software Engineer",
    "company": "Acme GmbH",
    "formattedLocation": "Berlin, DE",
    "salary": "€50,000 - €70,000",
    "snippet": "Looking for experienced developer...",
    "date": "2026-08-15",
    "url": "https://de.indeed.com/viewjob?jk=a1b2c3d4"
  }
]
```

#### Method 2: `window._initialData` (Detail Pages)

Individual job pages embed full data in `_initialData`:

```python
def parse_job_page(html: str):
    data = re.findall(r"_initialData=(\{.+?\});", html)
    if data:
        parsed = json.loads(data[0])
        return parsed["jobInfoWrapperModel"]["jobInfoModel"]
```

#### Method 3: `mosaic-data` Script Tag (2026 Reliable)

The `mosaic-data` script tag is more reliable than HTML parsing:

```python
# Search for <script type="application/ld+json"> or mosaic-data patterns
def extract_mosaic_data(html: str):
    match = re.search(
        r'<script[^>]*data-testid="mosaic-data"[^>]*>(.*?)</script>',
        html,
        re.DOTALL
    )
    if match:
        return json.loads(match.group(1))
```

### Pagination

Indeed uses `start` parameter (not page numbers):
```
https://de.indeed.com/jobs?q=Fachinformatiker&l=Berlin&start=0   # page 1
https://de.indeed.com/jobs?q=Fachinformatiker&l=Berlin&start=15  # page 2
https://de.indeed.com/jobs?q=Fachinformatiker&l=Berlin&start=30  # page 3
```

Page size is **15 jobs per page**. Stop when the last page returns fewer than 15 results.

### The Critical Insight from JobSpy

From `speedyapply/JobSpy` (the most successful open-source Indeed scraper):

> "Indeed is the best scraper currently with no rate limiting."
> "All job board endpoints are capped at around 1000 jobs on a given search."

JobSpy uses **plain HTTP requests** (no browser) to Indeed and reports zero rate limiting. The key is:
- Proper session handling (visit homepage first to get cookies)
- No TLS fingerprint issues on Indeed.de (as of 2026 — this may change)
- Country-specific domains: `de.indeed.com`, `uk.indeed.com`, etc.

### Apify Approach (Post-July 2026)

After Indeed upgraded Cloudflare in July 2026, **all HTTP-only scrapers were blocked**. The working approach (per `santamaria-automations/indeed-scraper`) is:
- **Camoufox** (Firefox-based stealth browser) + residential proxy
- Session rotation per query
- Cloudflare challenge detection and retry with fresh fingerprint

### What We Can Steal

- `window.mosaic.providerData` extraction pattern
- `window._initialData` extraction for detail pages
- Session bootstrap pattern (homepage → cookies → search)
- Country domain mapping for `de.indeed.com`

### Source Repos

| Repo | Stars | Notes |
|---|---|---|
| [speedyapply/JobSpy](https://github.com/speedyapply/JobSpy) | ~6k | Best Indeed scraper, plain HTTP |
| [Shree1978/Indeed-scraper](https://github.com/Shree1978/Indeed-scraper) | N/A | Playwright + mosaic JSON extraction |
| [Akash7677/Indeed-job-scrper-with-curl-cffi](https://github.com/Akash7677/Indeed-job-scrper-with-curl-cffi) | N/A | curl_cffi + Chrome impersonation |
| [data-scrape/indeed-scraper](https://github.com/data-scrape/indeed-scraper) | N/A | Implementation-focused, production patterns |

---

## 4. Anti-Detection Patterns

### curl_cffi — The One-Line Fix

**Repo:** [lexiforest/curl_cffi](https://github.com/lexiforest/curl_cffi) — most popular Python HTTP client for anti-bot evasion.

```python
from curl_cffi import requests

# Basic usage — one line to bypass TLS fingerprinting
resp = requests.get("https://example.com", impersonate="chrome")

# Pin to specific version for reproducibility
resp = requests.get(url, impersonate="chrome131")

# Mobile fingerprint
resp = requests.get(url, impersonate="chrome131_android")

# Custom JA3 + Akamai strings
resp = requests.get(url, ja3="...", akamai="...")
```

### What curl_cffi Actually Fixes

1. **TLS fingerprinting** — Matches Chrome's exact JA3/JA4 hash (cipher order, extensions, GREASE values)
2. **HTTP/2 fingerprint** — Negotiates h2 like a real browser
3. **Header order** — Chrome sends headers in a specific order; `requests` sends them differently

### Extra TLS/HTTP2 Fingerprint Settings (from glassdoor-bff-scraper)

The most robust production pattern adds these on top of `impersonate="chrome"`:

```python
EXTRA_FP = {
    "tls_permute_extensions": True,      # Chrome randomizes extension order
    "tls_grease": True,                  # GREASE (Generate Random Extensions)
    "tls_cert_compression": "brotli",    # Chrome uses brotli cert compression
    "tls_signature_algorithms": [        # Chrome's exact signature algo list
        "ecdsa_secp256r1_sha256",
        "rsa_pss_rsae_sha256",
        "rsa_pkcs1_sha256",
        "ecdsa_secp384r1_sha384",
        "rsa_pss_rsae_sha384",
        "rsa_pkcs1_sha384",
        "rsa_pss_rsae_sha512",
        "rsa_pkcs1_sha512",
    ],
}

from curl_cffi import requests as curl_requests

session = curl_requests.Session(
    impersonate="chrome",
    extra_fp=EXTRA_FP,
    default_headers=True,  # Generates browser-matching headers
)
```

### Session Management Pattern

```python
from curl_cffi import requests as curl_requests

session = curl_requests.Session(impersonate="chrome")

# First request gets cookies
session.get("https://example.com")

# Subsequent requests use the same session cookies
session.get("https://example.com/api/data")
```

### Header Order Matters

From the ITNEXT article: "If your TLS is perfect but you send `User-Agent` before `Accept` when Chrome sends it after — that alone can flag you."

`curl_cffi` with `default_headers=True` handles this automatically.

### Proxy Integration

```python
# Sticky proxy (same IP for session)
proxies = {"http": "http://user:pass@proxy:port", "https": "http://user:pass@proxy:port"}
session = curl_requests.Session(impersonate="chrome", proxies=proxies)

# Per-request proxy rotation
session.proxies = {"http": f"http://{new_proxy}", "https": f"http://{new_proxy}"}
```

### Cloudflare Detection Heuristics

```python
CF_CHALLENGE_MARKERS = [
    "Just a moment",
    "Checking your browser",
    "cf-browser-verification",
    "challenges.cloudflare.com",
    "_cf_chl_opt",
    "Attention Required! | Cloudflare",
    "Sorry, you have been blocked",
    "Enable JavaScript and cookies to continue",
]

DATADOME_MARKERS = [
    "datadome",
    "geo.captcha-delivery.com",
    "interstitial",
]

def is_blocked(resp) -> bool:
    if resp.status_code in (403, 429, 503):
        if resp.headers.get("cf-mitigated") == "challenge":
            return True
    text = resp.text[:5000].lower()
    for marker in CF_CHALLENGE_MARKERS + DATADOME_MARKERS:
        if marker.lower() in text:
            return True
    return False
```

### Retry with Exponential Backoff

```python
import random
import time

def safe_request(session, url, max_retries=3, backoff_base=2.0):
    for attempt in range(1, max_retries + 1):
        resp = session.get(url, timeout=30)
        if not is_blocked(resp):
            return resp
        if attempt < max_retries:
            delay = backoff_base ** (attempt - 1) + random.uniform(0, 2)
            time.sleep(delay)
    raise Exception(f"Blocked after {max_retries} attempts")
```

### Fingerprint Rotation (Production Pattern)

From the Glassdoor scraper — try multiple Chrome versions, fall back on block:

```python
FINGERPRINTS = ["chrome136", "chrome131", "chrome120"]

for fingerprint in FINGERPRINTS:
    try:
        session = create_session(impersonate=fingerprint)
        # ... do scraping ...
        if success:
            break
    except CloudflareBlockError:
        continue
```

### What We Can Steal

- `curl_cffi` session-based approach with `impersonate="chrome"`
- Extra TLS fingerprint settings from glassdoor-bff-scraper
- Challenge detection heuristics (markers + status codes)
- Retry with exponential backoff + jitter
- Fingerprint rotation fallback chain
- Sticky proxy for bootstrap, rotating proxy for data collection

---

## 5. Consolidated Implementation Strategy for German Job Boards

### Source Priority (easiest → hardest)

1. **Arbeitsagentur** — REST API, no anti-detection needed, pure HTTP GET
2. **Indeed.de** — `window.mosaic.providerData` extraction via `curl_cffi`
3. **Stepstone.de** — `__NEXT_DATA__` extraction via `curl_cffi`
4. **Glassdoor.de** — BFF API via `curl_cffi` (reference: glassdoor-bff-scraper)

### Recommended Tech Stack

```python
# Core scraping
from curl_cffi import requests as curl_requests

# Session with full Chrome impersonation
session = curl_requests.Session(
    impersonate="chrome",
    extra_fp={
        "tls_permute_extensions": True,
        "tls_grease": True,
        "tls_cert_compression": "brotli",
    },
    default_headers=True,
)

# Arbeitsagentur — no anti-detection needed
aa_resp = session.get(
    "https://rest.arbeitsagentur.de/jobboerse/jobsuche-service/pc/v6/jobs",
    headers={"X-API-Key": "jobboerse-jobsuche"},
    params={"was": "Fachinformatiker", "wo": "Berlin", "angebotsart": "4", "size": 100}
)

# Indeed.de — extract embedded JSON
indeed_resp = session.get("https://de.indeed.com/jobs?q=Fachinformatiker&l=Berlin")
mosaic_data = re.findall(
    r'window\.mosaic\.providerData\["mosaic-provider-jobcards"\]=(\{.+?\});',
    indeed_resp.text
)

# Stepstone.de — extract __NEXT_DATA__
stepstone_resp = session.get("https://www.stepstone.de/jobs/fachinformatiker/in-berlin")
next_data = re.search(
    r'<script id="__NEXT_DATA__" type="application/json">(.*?)</script>',
    stepstone_resp.text
)
```

### Rate Limiting Strategy

| Source | Delay Between Requests | Max Concurrent |
|---|---|---|
| Arbeitsagentur | 0.3s | Unlimited (no documented limit) |
| Indeed.de | 3-5s | 1 session at a time |
| Stepstone.de | 2-4s | 1 session at a time |

### Key Libraries

```
curl-cffi>=0.16.0    # TLS fingerprint impersonation
httpx>=0.27.0         # Async alternative (no fingerprint spoofing)
selectolax>=0.3.0     # Fast HTML parsing (optional)
```

---

## 6. Risks and Limitations

| Risk | Mitigation |
|---|---|
| Cloudflare updates block `chrome131` | Rotate fingerprints, keep `curl_cffi` updated |
| Indeed blocks all HTTP post-July 2026 | Fall back to Camoufox + residential proxy |
| Arbeitsagentur adds auth | Monitor the API, fallback to web scraping |
| Rate limits on Indeed/Stepstone | Respect delays, use residential proxies |
| Legal issues (ToS violations) | Data is public; check jurisdiction |

### Monitoring Checklist

- [ ] Arbeitsagentur API key rotation (unlikely but possible)
- [ ] Cloudflare fingerprint updates (check curl_cffi releases)
- [ ] Indeed anti-bot upgrade cadence (~quarterly)
- [ ] Stepstone Next.js data shape changes
- [ ] Glassdoor BFF endpoint deprecation
