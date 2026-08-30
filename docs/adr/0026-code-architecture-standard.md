# ADR-0026: Code Architecture Standard — Matt Pocock / David Beazley Level

**Status:** Accepted  
**Date:** 2026-08-27  
**Decision Makers:** Kenny  
**Tags:** architecture, code-quality, types, composability, maintainability

## Context

This project will be maintained, extended, and possibly handed off. The codebase must be:

1. **Flexible** — new Sources, new AI providers, new Correspondence types, new Statuses added without modifying existing code
2. **Maintainable** — every function does one thing, every type tells a story, every edge case is handled
3. **Modular** — components swap at seams without touching internals

We adopt two complementary philosophies:

- **Matt Pocock** (Total TypeScript): Type-driven design, discriminated unions, branded types, exhaustive pattern matching, "make illegal states unrepresentable"
- **David Beazley** (Python fluency): Generators as pipelines, context managers for resource lifecycles, decorators for cross-cutting concerns, ABCs as interface contracts, composition over inheritance

This ADR is the law. Every PR is measured against it.

---

## Decision

### 1. Discriminated Unions for All State Machines

Every stateful entity uses a discriminated union (TypeScript) or tagged union (Python dataclasses). No boolean flags. No string literals. No nullable status fields.

**TypeScript (Frontend):**

```typescript
// BAD
interface Application {
  status: string;
  sent_at: string | null;
  interview_at: string | null;
  rejected_at: string | null;
}

// GOOD
type ApplicationStatus =
  | { kind: "sent"; sent_at: string }
  | { kind: "no_response"; since: string }
  | { kind: "replied"; intent: EmailIntent; replied_at: string }
  | { kind: "interview"; scheduled_at: string }
  | { kind: "rejected"; rejected_at: string; reason?: string }
  | { kind: "offer"; offer_at: string }
  | { kind: "withdrawn"; withdrawn_at: string; reason?: string };

// Exhaustive match — compiler warns if you miss a case
function statusLabel(status: ApplicationStatus): string {
  switch (status.kind) {
    case "sent": return "Sent";
    case "no_response": return "Awaiting Response";
    case "replied": return "Replied";
    case "interview": return "Interview Scheduled";
    case "rejected": return "Rejected";
    case "offer": return "Offer Received";
    case "withdrawn": return "Withdrawn";
    // No default — TypeScript enforces exhaustiveness
  }
}
```

**Python (Backend):**

```python
from dataclasses import dataclass
from enum import Enum

class StatusKind(Enum):
    SENT = "sent"
    NO_RESPONSE = "no_response"
    REPLIED = "replied"
    INTERVIEW = "interview"
    REJECTED = "rejected"
    OFFER = "offer"
    WITHDRAWN = "withdrawn"

@dataclass(frozen=True)
class Sent:
    kind: StatusKind = StatusKind.SENT
    sent_at: str = ""

@dataclass(frozen=True)
class NoResponse:
    kind: StatusKind = StatusKind.NO_RESPONSE
    since: str = ""

@dataclass(frozen=True)
class Replied:
    kind: StatusKind = StatusKind.REPLIED
    intent: str = ""
    replied_at: str = ""

@dataclass(frozen=True)
class Interview:
    kind: StatusKind = StatusKind.INTERVIEW
    scheduled_at: str = ""

@dataclass(frozen=True)
class Rejected:
    kind: StatusKind = StatusKind.REJECTED
    rejected_at: str = ""
    reason: str | None = None

@dataclass(frozen=True)
class Offer:
    kind: StatusKind = StatusKind.OFFER
    offer_at: str = ""

@dataclass(frozen=True)
class Withdrawn:
    kind: StatusKind = StatusKind.WITHDRAWN
    withdrawn_at: str = ""
    reason: str | None = None

ApplicationStatus = Sent | NoResponse | Replied | Interview | Rejected | Offer | Withdrawn

# Exhaustive match via match statement (Python 3.10+)
def status_label(status: ApplicationStatus) -> str:
    match status:
        case Sent(): return "Sent"
        case NoResponse(): return "Awaiting Response"
        case Replied(): return "Replied"
        case Interview(): return "Interview Scheduled"
        case Rejected(): return "Rejected"
        case Offer(): return "Offer Received"
        case Withdrawn(): return "Withdrawn"
```

**Rule:** Every enum, every status, every state transition is a type. The compiler catches missing cases. Tests verify transitions. No string comparisons for state.

---

### 2. Branded Types for Domain Identity

Every entity that has a unique identity uses a branded type. Never pass raw strings or numbers as IDs.

**TypeScript:**

```typescript
type OpportunityId = string & { readonly __brand: "OpportunityId" };
type ApplicationId = string & { readonly __brand: "ApplicationId" };
type CoverLetterId = string & { readonly __brand: "CoverLetterId" };

function OpportunityId(id: string): OpportunityId {
  return id as OpportunityId;
}

// Compiler prevents this:
// const app_id: ApplicationId = OpportunityId("opp_123"); // ERROR
```

**Python:**

```python
from dataclasses import dataclass

@dataclass(frozen=True, slots=True)
class OpportunityId:
    value: str

@dataclass(frozen=True, slots=True)
class ApplicationId:
    value: str

@dataclass(frozen=True, slots=True)
class CoverLetterId:
    value: str

# Runtime validation at boundaries
def opportunity_id(raw: str) -> OpportunityId:
    if not raw.startswith("opp_"):
        raise ValueError(f"Invalid opportunity ID: {raw}")
    return OpportunityId(raw)
```

**Rule:** IDs are never bare strings. Function signatures declare which entity they expect. The type system prevents mixing up OpportunityId with ApplicationId.

---

### 3. Builder Pattern for Complex Configuration

Objects with many optional fields use builders. No god-objects with 20 optional parameters.

**Python:**

```python
from dataclasses import dataclass, field

@dataclass(frozen=True)
class ScrapeQuery:
    job_title: str
    city: str
    radius_km: int = 25
    salary_min: int | None = None
    schulabschluss: str | None = None
    fuehrerschein: bool | None = None
    date_from: str | None = None

class ScrapeQueryBuilder:
    def __init__(self, job_title: str, city: str):
        self._job_title = job_title
        self._city = city
        self._radius_km = 25
        self._salary_min = None
        self._schulabschluss = None
        self._fuehrerschein = None
        self._date_from = None

    def radius(self, km: int) -> "ScrapeQueryBuilder":
        self._radius_km = km
        return self

    def salary_min(self, amount: int) -> "ScrapeQueryBuilder":
        self._salary_min = amount
        return self

    def schulabschluss(self, level: str) -> "ScrapeQueryBuilder":
        self._schulabschluss = level
        return self

    def fuehrerschein(self, required: bool) -> "ScrapeQueryBuilder":
        self._fuehrerschein = required
        return self

    def date_from(self, date_str: str) -> "ScrapeQueryBuilder":
        self._date_from = date_str
        return self

    def build(self) -> ScrapeQuery:
        return ScrapeQuery(
            job_title=self._job_title,
            city=self._city,
            radius_km=self._radius_km,
            salary_min=self._salary_min,
            schulabschluss=self._schulabschluss,
            fuehrerschein=self._fuehrerschein,
            date_from=self._date_from,
        )

# Usage
query = (
    ScrapeQueryBuilder("Fachinformatiker", "Berlin")
    .radius(50)
    .salary_min(800)
    .fuehrerschein(False)
    .build()
)
```

**TypeScript:**

```typescript
interface ScrapeQuery {
  readonly jobTitle: string;
  readonly city: string;
  readonly radiusKm: number;
  readonly salaryMin?: number;
  readonly schulabschluss?: string;
  readonly fuehrerschein?: boolean;
  readonly dateFrom?: string;
}

class ScrapeQueryBuilder {
  private radiusKm = 25;
  private salaryMin?: number;
  private schulabschluss?: string;
  private fuehrerschein?: boolean;
  private dateFrom?: string;

  constructor(
    private readonly jobTitle: string,
    private readonly city: string
  ) {}

  radius(km: number): this {
    this.radiusKm = km;
    return this;
  }

  salaryMin(amount: number): this {
    this.salaryMin = amount;
    return this;
  }

  build(): ScrapeQuery {
    return {
      jobTitle: this.jobTitle,
      city: this.city,
      radiusKm: this.radiusKm,
      salaryMin: this.salaryMin,
      schulabschluss: this.schulabschluss,
      fuehrerschein: this.fuehrerschein,
      dateFrom: this.dateFrom,
    };
  }
}
```

**Rule:** No more than 3 positional parameters in any function or constructor. Everything else is a builder method or an options object.

---

### 4. Generators as Pipelines (Python)

Data flows through generator pipelines. No intermediate lists. No mutation. Each stage is a pure function.

```python
from collections.abc import Generator

def fetch_pages(source_url: str) -> Generator[bytes, None, None]:
    """Fetch paginated results from API."""
    page = 1
    while True:
        response = requests.get(f"{source_url}?page={page}")
        data = response.json()
        if not data["results"]:
            break
        yield response.content
        page += 1

def parse_opportunities(raw_pages: Generator[bytes, None, None]) -> Generator[dict, None, None]:
    """Parse raw HTML/JSON into Opportunity dicts."""
    for page in raw_pages:
        for item in json.loads(page)["stellenangebote"]:
            yield normalize_opportunity(item)

def apply_hard_filters(
    opportunities: Generator[dict, None, None],
    criteria: ScrapeQuery,
) -> Generator[dict, None, None]:
    """Filter out non-matching Opportunities."""
    for opp in opportunities:
        if matches_hard_filters(opp, criteria):
            yield opp

def score_opportunities(
    filtered: Generator[dict, None, None],
    profile: CriteriaProfile,
) -> Generator[ScoredOpportunity, None, None]:
    """Score each surviving Opportunity."""
    for opp in filtered:
        score = compute_score(opp, profile)
        yield ScoredOpportunity(opportunity=opp, score=score)

# Pipeline composition — zero intermediate lists
pipeline = score_opportunities(
    apply_hard_filters(
        parse_opportunities(
            fetch_pages("https://rest.arbeitsagentur.de/jobboerse/jobsuche")
        ),
        query,
    ),
    profile,
)

for scored in pipeline:
    display(scored)
```

**Rule:** `for` loops that append to a list are a code smell. Use generators. Each stage yields, the consumer pulls. Memory stays flat regardless of data volume.

---

### 5. Context Managers for Resource Lifecycles (Python)

Every resource with a lifecycle (database connections, HTTP sessions, file handles, temp directories) is wrapped in a context manager. Never手动 cleanup.

```python
from contextlib import contextmanager
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession

@contextmanager
def database_session(db_path: str) -> Generator[AsyncSession, None, None]:
    """Yield a session, commit on success, rollback on failure."""
    engine = create_async_engine(f"sqlite+aiosqlite:///{db_path}")
    session = AsyncSession(engine)
    try:
        yield session
        await session.commit()
    except Exception:
        await session.rollback()
        raise
    finally:
        await session.close()
        await engine.dispose()

@contextmanager
def curl_session(impersonate: str = "chrome") -> Generator[CurlSession, None, None]:
    """Yield a curl_cffi session with proper TLS fingerprinting."""
    session = Session(impersonate=impersonate)
    try:
        yield session
    finally:
        session.close()

# Usage — no manual cleanup
with database_session("app.db") as session:
    opportunities = await session.execute(select(Opportunity))

with curl_session("chrome") as curl:
    response = curl.get("https://stepstone.de/jobs")
```

**Rule:** `__init__` acquires, `__del__` releases is a code smell. Use context managers. The `with` statement is the contract.

---

### 6. Decorators for Cross-Cutting Concerns

Logging, throttling, caching, retry, circuit-breaking — all implemented as decorators. Business logic never mentions them.

```python
import functools
import time
from collections.abc import Callable

def throttle(min_seconds: float = 45.0, jitter_range: tuple[float, float] = (5.0, 18.0)):
    """Enforce minimum delay between calls with random jitter."""
    import random
    last_called = [0.0]

    def decorator(func: Callable) -> Callable:
        @functools.wraps(func)
        def wrapper(*args, **kwargs):
            elapsed = time.time() - last_called[0]
            delay = min_seconds + random.uniform(*jitter_range)
            if elapsed < delay:
                time.sleep(delay - elapsed)
            last_called[0] = time.time()
            return func(*args, **kwargs)
        return wrapper
    return decorator

def circuit_breaker(failure_threshold: int = 5, cooldown_seconds: float = 300.0):
    """Trip circuit after N failures, cooldown before retry."""
    state = {"failures": 0, "tripped_at": 0.0}

    def decorator(func: Callable) -> Callable:
        @functools.wraps(func)
        def wrapper(*args, **kwargs):
            if state["failures"] >= failure_threshold:
                elapsed = time.time() - state["tripped_at"]
                if elapsed < cooldown_seconds:
                    raise CircuitOpen(f"Circuit open, {cooldown_seconds - elapsed:.0f}s remaining")
                state["failures"] = 0
            try:
                result = func(*args, **kwargs)
                state["failures"] = 0
                return result
            except Exception as e:
                state["failures"] += 1
                if state["failures"] >= failure_threshold:
                    state["tripped_at"] = time.time()
                raise
        return wrapper
    return decorator

# Usage — business logic is clean
@throttle(min_seconds=45.0)
@circuit_breaker(failure_threshold=5, cooldown_seconds=300.0)
def send_email(service, message: dict) -> dict:
    return service.users().messages().send(userId="me", body=message).execute()
```

**Rule:** If you see `time.sleep` inside a business function, extract it to a decorator. If you see try/retry logic mixed with domain logic, extract it to a decorator.

---

### 7. ABCs as Interface Contracts (Python)

Every seam is defined by an ABC. Implementations are interchangeable. Tests mock the ABC, not the implementation.

```python
from abc import ABC, abstractmethod

class ScraperAdapter(ABC):
    """Contract: every Source implements this interface."""

    @abstractmethod
    def name(self) -> str:
        """Source identifier (e.g., 'arbeitsagentur', 'stepstone')."""
        ...

    @abstractmethod
    async def scrape(self, query: ScrapeQuery) -> list[RawOpportunity]:
        """Fetch Opportunities matching query."""
        ...

    @abstractmethod
    def health(self) -> SourceHealth:
        """Current health status of this Source."""
        ...

class ArbeitsagenturAdapter(ScraperAdapter):
    def name(self) -> str:
        return "arbeitsagentur"

    async def scrape(self, query: ScrapeQuery) -> list[RawOpportunity]:
        # Implementation details
        ...

    def health(self) -> SourceHealth:
        return SourceHealth.OK

# Tests mock the ABC, not the implementation
def test_scrape_arbeitsagentur():
    mock_adapter = Mock(spec=ScraperAdapter)
    mock_adapter.scrape.return_value = [fixture_opportunity()]
    results = await pipeline.scrape(mock_adapter, query)
    assert len(results) == 1
```

**Rule:** No `import concrete_class` in business logic. Only `from abc import ABC`. Implementations are injected. Tests mock the contract.

---

### 8. Pure Functions at the Core

Core logic (scoring, filtering, normalization, classification) is pure: same input → same output, no side effects, no I/O.

```python
# PURE — core logic, testable with assert
def compute_match_score(opportunity: dict, profile: CriteriaProfile) -> float:
    """Deterministic scoring. No network, no DB, no randomness."""
    hard_filter_result = evaluate_hard_filters(opportunity, profile)
    if not hard_filter_result.passed:
        return 0.0

    soft_scores = {
        "distance": score_distance(opportunity, profile),
        "salary": score_salary(opportunity, profile),
        "keyword": score_keyword_match(opportunity, profile),
        "recency": score_recency(opportunity),
    }

    weights = profile.soft_weights
    return sum(soft_scores[k] * weights.get(k, 0) for k in soft_scores)

# IMPURE — edge, handles I/O
async def send_email(service, message: dict) -> dict:
    return service.users().messages().send(userId="me", body=message).execute()
```

**Rule:** The ratio of pure to impure functions should be at least 5:1. If a function does I/O, it stays at the boundary. If it computes, it's pure.

---

### 9. Immutability by Default

All data structures are frozen/immutable unless mutation is explicitly required.

**Python:**

```python
@dataclass(frozen=True, slots=True)
class Opportunity:
    id: str
    source: str
    title: str
    company: str
    city: str
    source_url: str
    posted_at: str | None = None
    salary_min: int | None = None
    salary_max: int | None = None
    description_html: str = ""

# Mutation returns a new instance
def with_match_score(opp: Opportunity, score: float) -> Opportunity:
    return Opportunity(
        id=opp.id,
        source=opp.source,
        title=opp.title,
        company=opp.company,
        city=opp.city,
        source_url=opp.source_url,
        posted_at=opp.posted_at,
        salary_min=opp.salary_min,
        salary_max=opp.salary_max,
        description_html=opp.description_html,
    )
```

**TypeScript:**

```typescript
interface Opportunity {
  readonly id: OpportunityId;
  readonly source: Source;
  readonly title: string;
  readonly company: string;
  readonly city: string;
  readonly sourceUrl: string;
  readonly postedAt?: string;
  readonly salaryMin?: number;
  readonly salaryMax?: number;
  readonly descriptionHtml: string;
}
```

**Rule:** `frozen=True` (Python) and `readonly` (TypeScript) are the defaults. Mutation requires a comment explaining why.

---

### 10. Exhaustive Pattern Matching

Every `match`/`switch` on a discriminated union must be exhaustive. No `default`/`_` cases that hide missing branches.

**TypeScript:**

```typescript
function getIntentLabel(intent: EmailIntent): string {
  switch (intent.kind) {
    case "rejection": return "Rejection";
    case "interview_invite": return "Interview Invitation";
    case "offer": return "Offer";
    case "generic_ack": return "Acknowledgment";
    case "unclear": return "Unclear";
    // No default — compiler catches missing cases
  }
}

// If you add a new intent to EmailIntent and forget to update this function,
// TypeScript throws a compile error.
```

**Python:**

```python
def get_intent_label(intent: EmailIntent) -> str:
    match intent:
        case Rejection(): return "Rejection"
        case InterviewInvite(): return "Interview Invitation"
        case Offer(): return "Offer"
        case GenericAck(): return "Acknowledgment"
        case Unclear(): return "Unclear"
    # If you add a new variant and forget this match,
    # Python raises MatchError at runtime (test catches it)
```

**Rule:** No `default` cases on discriminated unions. Tests must cover every variant. The compiler (TypeScript) or test suite (Python) catches missing branches.

---

## Consequences

### What We Gain

| Benefit | How |
|---------|-----|
| **Compile-time safety** | Discriminated unions + branded types catch mixing up states and IDs |
| **Refactor confidence** | Add a new Status variant → compiler tells you every function that needs updating |
| **Testability** | Pure functions + ABC seams = unit tests without mocks of internals |
| **Readability** | Builder pattern makes configuration self-documenting |
| **Memory efficiency** | Generator pipelines process data lazily, no intermediate lists |
| **Resource safety** | Context managers guarantee cleanup, no leaked connections |
| **Separation of concerns** | Decorators handle throttling/retry, business logic stays clean |

### What We Forbid

| Anti-pattern | Replacement |
|-------------|-------------|
| `status: string` | Discriminated union with `kind` field |
| `id: string` | Branded type (`OpportunityId`, `ApplicationId`) |
| God-object constructor with 10+ params | Builder pattern |
| `for x in items: results.append(...)` | Generator pipeline |
| Manual `session.close()` / `try/finally` | Context manager |
| `time.sleep` inside business logic | `@throttle` decorator |
| `import ConcreteClass` in business code | `from abc import ABC` + dependency injection |
| `match x: case _: ...` (wildcard default) | Exhaustive cases, no default |
| Mutable dataclasses | `frozen=True` by default |
| `any` type (TypeScript) | Specific discriminated union |

### Enforcement

- **PR review**: Every PR is checked against these 10 rules
- **TypeScript compiler**: Catches missing discriminated union branches, branded type mismatches
- **Python tests**: `pytest` with `--strict-markers` catches missing match cases
- **Linting**: `ruff` (Python) + `eslint` (TypeScript) configured with these rules

---

## References

- Matt Pocock, Total TypeScript: https://www.totaltypescript.com
- David Beazley, Python 3 Deep Dive: https://github.com/dabeaz-course/python3
- discriminated-union: https://www.typescriptlang.org/docs/handbook/2/narrowing.html#discriminated-unions
- Python match statement: https://docs.python.org/3/whatsnew/3.10.html#pep-634-structural-pattern-matching
