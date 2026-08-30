# API Reverse-Engineering Spec — Ausbildung     Automator v2

**Sources:** Arbeitsagentur (REST API), Stepstone.de (Next.js extraction), Ausbildung.de (HTML scraping)
**Status:** Combined from manual Network Inspector debugging, open-source repo research, and architectural reasoning

---

## 1. Arbeitsagentur — REST API (Thin Trusting Adapter)

### Why This Is Easy

Arbeitsagentur maintains a public REST API at `rest.arbeitsagentur.de`. The `X-API-Key: jobboerse-jobsuche` is a hardcoded client ID shipped in their own frontend app — not a secret. No signup, no key rotation, no documented rate limiting. This is the one source where we can write a thin, trusting adapter per ADR-0009.

### Endpoints

| Endpoint | URL | Purpose |
|---|---|---|
| Job Search | `GET /jobboerse/jobsuche-service/pc/v6/jobs` | Search with filters |
| Job Details | `GET /jobboerse/jobsuche-service/pc/v4/jobdetails/{base64(refnr)}` | Full job description |
| Employer Logo | `GET /vermittlung/ag-darstellung-service/ct/v1/arbeitgeberlogo/{hash}` | Company logo |

Base URL: `https://rest.arbeitsagentur.de`

### Authentication

```
X-API-Key: jobboerse-jobsuche
```

No tokens, no OAuth, no session management. Static header on every request.

### Search Parameters

| Parameter | Type | Description | Example |
|---|---|---|---|
| `was` | string | Job title keywords | `"Fachinformatiker"` |
| `wo` | string | City/location | `"Berlin"` |
| `umkreis` | int | Radius in km | `200` |
| `angebotsart` | int | **4 = Ausbildung/Duales Studium** | `4` |
| `veroeffentlichtseit` | int | Days since published (0-100) | `30` |
| `page` | int | Page number (1-indexed) | `1` |
| `size` | int | Results per page (max 100) | `100` |
| `berufsfeld` | string | Job field filter | `"Informatik"` |
| `arbeitszeit` | string | vz=TZ=Full/Part, snw=Night/Weekend | `"vz"` |
| `befristung` | int | 1=Fixed-term, 2=Permanent | `1` |

**Critical:** `angebotsart=4` is the Ausbildung filter. Without it, you get all job types.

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

### Response Shape (Details)

```json
{
  "stellenangebotsTitel": "Fachinformatiker Anwendungsentwicklung",
  "stellenangebotsBeschreibung": "<p>HTML job description...</p>",
  "referenznummer": "10001-1002716922-S",
  "arbeitgeberKundennummerHash": "Z-HzVkUCLGQiQFxQSAICs302sSdB9Sp7XtgOiO4GGCA=",
  "externeUrl": null
}
```

### Key Fields → Our Schema Mapping

| API Field | Our Schema | Notes |
|---|---|---|
| `referenznummer` | `Opportunity.source_url` (dedup key) | Base64-encode for detail calls |
| `stellenangebotsTitel` | `Opportunity.job_title` | |
| `firma` | `Company.name` | Link via company dedup |
| `stellenlokationen[0].adresse.ort` | `Opportunity.city` | |
| `stellenlokationen[0].adresse.plz` | `Opportunity.zip` | |
| `datumErsteVeroeffentlichung` | `Opportunity.scraped_at` | ISO datetime |
| `gehaltsspanneVon/Bis` | `Opportunity.salary_min/max` | Annual EUR |
| `vertragsdauer` | `Opportunity.contract_duration` | Parse "12 Monate" → int months |
| `hauptberuf` | `Opportunity.industry` | Map to Branche |
| `stellenangebotsBeschreibung` | `Opportunity.raw_description` | HTML, sanitize per ADR-0016 |
| `externeUrl` | `Opportunity.external_url` | Non-null = external posting |

### Pagination

Simple offset paging. Loop until `len(ergebnisliste) < size` or results >= user limit.

```python
page = 1
all_results = []
while True:
    resp = session.get(SEARCH_URL, params={**base_params, "page": page, "size": 100})
    data = resp.json()
    results = data["ergebnisliste"]
    all_results.extend(results)
    if len(results) < 100 or len(all_results) >= max_results:
        break
    page += 1
    time.sleep(0.3)  # Good citizen delay
```

### Rate Limiting

Not documented. Community practice: 0.3s delay between pages. No hard limit observed.

### What We Steal

- Entire API shape (endpoints, params, response fields)
- `angebotsart=4` for Ausbildung filtering
- 0.3s inter-page delay
- Base64 encoding for detail calls

### Fixture Tests (Defensive)

Even though this API is stable, we still need fixture tests per ADR-0009:
- Save a sample search response JSON as test fixture
- Save a sample detail response JSON as test fixture
- Test parser against fixtures, not live API
- Run live API test separately (integration test, not unit test)

---

## 2. Stepstone.de — Next.js `__NEXT_DATA__` Extraction (Defensive Adapter)

### Why This Is Fragile

Stepstone is a Next.js app. Job data is embedded in `<script id="__NEXT_DATA__">` as JSON. This is an implementation detail of their frontend, not a published contract. A framework migration (Pages Router → App Router) or bundling change can silently kill this access path with zero warning per ADR-0009.

### Anti-Bot Protection

- **Cloudflare WAF** — TLS fingerprinting (JA3/JA4) + JavaScript challenges
- Datacenter IPs blocked immediately
- Requires `curl_cffi` with Chrome impersonation + residential proxy for production

### Extraction Strategy

```python
import json
import re
from curl_cffi import requests as curl_requests

session = curl_requests.Session(impersonate="chrome")

# Search URL format
url = "https://www.stepstone.de/jobs/informatik/in-berlin"

resp = session.get(url)

# Method 1: __NEXT_DATA__ (Pages Router)
match = re.search(
    r'<script id="__NEXT_DATA__" type="application/json">(.*?)</script>',
    resp.text
)
if match:
    data = json.loads(match.group(1))
    jobs = data["props"]["pageProps"]["searchResults"]["jobList"]

# Method 2: self.__next_f.push (App Router — if __NEXT_DATA__ is missing)
# Parse array of stringified JSON chunks from streaming Server Components
```

### Pagination

URL-based:
```
https://www.stepstone.de/jobs/informatik/in-berlin?sort=date&page=2
```

### Expected Response Shape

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

**Note:** This shape is inferred from repo research. Actual shape must be verified via Network Inspector debugging. Field names may differ.

### Key Fields → Our Schema Mapping

| Extracted Field | Our Schema | Notes |
|---|---|---|
| `title` | `Opportunity.job_title` | |
| `company` | `Company.name` | Dedup by name |
| `location` | `Opportunity.city` | Parse city from "Berlin, DE" |
| `url` | `Opportunity.source_url` | Dedup key |
| `salary` | `Opportunity.salary_text` | Parse "€28,000 - €35,000" → min/max |
| `postedDate` | `Opportunity.scraped_at` | Parse date |

### Fixture Tests (Critical per ADR-0009)

This source requires defensive fixture testing because the data shape can change without warning:

1. **Save raw HTML fixtures** from Network Inspector:
   - Search results page HTML (save full response body)
   - Job detail page HTML
   - Save with timestamps — know when each fixture was captured

2. **Save parsed JSON fixtures**:
   - The extracted `__NEXT_DATA__` JSON blob
   - The normalized Opportunity fields after parsing

3. **Test pipeline**:
   - Unit test: parse fixture HTML → extract JSON → normalize to Opportunity fields
   - Assert field names, types, required fields
   - If parsing breaks (Stepstone changed their frontend), the test fails before users notice

4. **Fixture refresh cadence**:
   - Manual refresh when parser breaks (not automated — we don't know when Stepstone changes)
   - Source health monitoring (ADR-0014) will surface the break

### Rate Limiting

| Delay | Value |
|---|---|
| Between requests | 2-4 seconds |
| Concurrent sessions | 1 at a time |

### Risks

| Risk | Mitigation |
|---|---|
| `__NEXT_DATA__` removed (App Router migration) | Check for `self.__next_f.push` fallback |
| Cloudflare blocks `chrome131` | Rotate fingerprints per ADR-0002 |
| Data shape changes | Fixture tests catch it, source health monitoring surfaces it |

---

## 3. Ausbildung.de — HTML Scraping (Defensive Adapter)

### Why This Is the Hardest

Ausbildung.de uses dynamic rendering (infinite scroll, JavaScript-loaded content). Unlike Stepstone's clean JSON extraction, this requires parsing HTML from a page that may or may not have its data embedded in a script tag.

### Anti-Bot Protection

- Standard Cloudflare (less aggressive than Indeed/Stepstone)
- No DataDome observed
- `curl_cffi` with Chrome impersonation should suffice

### Extraction Strategy (To Be Verified)

Based on research patterns, Ausbildung.de likely uses one of:

1. **Embedded JSON in script tag** (like Stepstone) — check for `__INITIAL_STATE__`, `window.__data__`, or similar
2. **Server-rendered HTML** — parse job cards directly from HTML elements
3. **API calls** — check Network Inspector for XHR/fetch requests that return JSON

**This source needs active Network Inspector debugging.** The exact extraction method is not yet confirmed.

### URL Patterns (To Be Verified)

```
https://www.ausbildung.de/jobs?search=Fachinformatiker&location=Berlin
https://www.ausbildung.de/stellenangebote?query=Informatik&ort=Muenchen
```

### Fixture Tests (Critical per ADR-0009)

Same defensive pattern as Stepstone:
1. Save raw HTML fixtures from Network Inspector
2. Save parsed JSON/normalized fixtures
3. Test parser against fixtures
4. Source health monitoring (ADR-0014) will surface breaks

### Rate Limiting

| Delay | Value |
|---|---|
| Between requests | 2-4 seconds |
| Concurrent sessions | 1 at a time |

---

## 4. Anti-Detection Infrastructure (Shared Across All Sources)

### curl_cffi Session Setup

```python
from curl_cffi import requests as curl_requests

EXTRA_FP = {
    "tls_permute_extensions": True,
    "tls_grease": True,
    "tls_cert_compression": "brotli",
    "tls_signature_algorithms": [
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

def create_session(fingerprint: str = "chrome") -> curl_requests.Session:
    return curl_requests.Session(
        impersonate=fingerprint,
        extra_fp=EXTRA_FP,
        default_headers=True,
    )
```

### Cloudflare Challenge Detection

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

### Fingerprint Rotation

```python
FINGERPRINTS = ["chrome136", "chrome131", "chrome120"]

def create_session_with_fallback():
    for fp in FINGERPRINTS:
        try:
            session = create_session(fp)
            # Test with a lightweight request
            resp = session.get("https://www.stepstone.de", timeout=10)
            if not is_blocked(resp):
                return session
        except Exception:
            continue
    raise Exception("All fingerprints blocked")
```

---

## 5. Deduplication Strategy

### Cross-Source Dedup

Opportunities from different sources may represent the same job. Dedup key: normalized `source_url` OR (`job_title` + `company_name` hash).

```python
import hashlib

def dedup_key(job: dict) -> str:
    """Generate dedup key for cross-source dedup."""
    if job.get("source_url"):
        return job["source_url"]
    # Fallback: hash title + company
    raw = f"{job['job_title'].lower().strip()}|{job['company_name'].lower().strip()}"
    return hashlib.sha256(raw.encode()).hexdigest()[:16]
```

### Within-Source Dedup

Arbeitsagentur uses `referenznummer` as unique ID. Stepstone uses `url`. Ausbildung.de — TBD based on what's in the HTML.

---

## 6. JD Sanitization (ADR-0016)

Sanitize scraped job description text before LLM injection:

```python
import re
from bs4 import BeautifulSoup

INJECTION_PATTERNS = [
    r"ignore previous instructions",
    r"system:",
    r"assistant:",
    r"<script",
    r"javascript:",
]

def sanitize_jd(html: str, max_length: int = 4000) -> str:
    # Strip HTML
    text = BeautifulSoup(html, "html.parser").get_text()
    # Normalize whitespace
    text = re.sub(r"\s+", " ", text).strip()
    # Truncate
    text = text[:max_length]
    # Filter injection patterns
    for pattern in INJECTION_PATTERNS:
        text = re.sub(pattern, "", text, flags=re.IGNORECASE)
    return text
```

---

## 7. Source Health Monitoring (ADR-0014)

```python
from enum import Enum

class SourceHealth(str, Enum):
    OK = "ok"
    TIMEOUT = "timeout"
    ERROR = "error"

def update_source_health(source: str, success: bool, error: str = None):
    """Update source health status after scrape attempt."""
    if success:
        health = SourceHealth.OK
    elif "timeout" in str(error).lower():
        health = SourceHealth.TIMEOUT
    else:
        health = SourceHealth.ERROR
    
    db.execute(
        "UPDATE sources SET health = ?, last_check = datetime('now') WHERE name = ?",
        (health.value, source)
    )
```

---

## 8. Implementation Priority

| Source | Priority | Why |
|---|---|---|
| Arbeitsagentur | P2 | Easiest, proven, public API |
| Stepstone.de | P9 | Defensive adapter, needs fixture tests |
| Ausbildung.de | P9 | Hardest, needs Network Inspector debugging first |

Arbeitsagentur is built first (P2) because it's the only source we can implement with certainty. Stepstone and Ausbildung.de are deferred to P9 because they require active debugging and fixture creation — work that should happen after the core pipeline is proven with the reliable source.
