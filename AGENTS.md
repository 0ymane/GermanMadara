# AGENTS.md — Ausbildung Automator v2

## Before You Write Code

Read `docs/adr/0026-code-architecture-standard.md`. It is the law.

## Code Generation Rules

When generating code for this project, follow these patterns exactly. No exceptions.

### 1. Discriminated Unions for All State Machines

Every stateful entity uses a discriminated union with a `kind` field. No nullable status fields. No string literals for states.

```typescript
type ApplicationStatus =
  | { kind: "sent"; sent_at: string }
  | { kind: "no_response"; since: string }
  | { kind: "replied"; intent: EmailIntent; replied_at: string };
```

```python
@dataclass(frozen=True)
class Sent:
    kind: StatusKind = StatusKind.SENT
    sent_at: str = ""
```

### 2. Branded Types for Domain IDs

Never use bare strings or numbers as IDs. Every entity gets a branded type.

```typescript
type OpportunityId = string & { readonly __brand: "OpportunityId" };
```

```python
@dataclass(frozen=True, slots=True)
class OpportunityId:
    value: str
```

### 3. Builder Pattern for Configuration

No more than 3 positional parameters. Everything else is a builder or options object.

```python
query = (
    ScrapeQueryBuilder("Fachinformatiker", "Berlin")
    .radius(50)
    .salary_min(800)
    .build()
)
```

### 4. Generators as Pipelines (Python)

No `for` loops that append to lists. Use generators.

```python
# BAD
results = []
for opp in opportunities:
    if matches(opp, criteria):
        results.append(score(opp))

# GOOD
def filter_and_score(opportunities, criteria):
    for opp in opportunities:
        if matches(opp, criteria):
            yield score(opp)
```

### 5. Context Managers for Resources

Every resource with a lifecycle uses a context manager. No manual cleanup.

```python
with database_session("app.db") as session:
    result = await session.execute(query)
# Session auto-commits or rollbacks
```

### 6. Decorators for Cross-Cutting Concerns

`time.sleep` inside business logic is a code smell. Extract to `@throttle`. Try/retry logic mixed with domain code → extract to `@circuit_breaker`.

```python
@throttle(min_seconds=45.0)
@circuit_breaker(failure_threshold=5)
def send_email(service, message):
    return service.users().messages().send(userId="me", body=message).execute()
```

### 7. ABCs as Interface Contracts

Every seam is defined by an ABC. Business logic imports the ABC, not the implementation.

```python
class ScraperAdapter(ABC):
    @abstractmethod
    async def scrape(self, query: ScrapeQuery) -> list[RawOpportunity]: ...
```

### 8. Pure Functions at the Core

Scoring, filtering, normalization, classification — all pure. Same input → same output, no I/O.

```python
# PURE
def compute_match_score(opportunity: dict, profile: CriteriaProfile) -> float:
    ...

# IMPURE (edge only)
async def send_email(service, message: dict) -> dict:
    ...
```

### 9. Immutability by Default

All dataclasses use `frozen=True` and `slots=True`. All TypeScript interfaces use `readonly`.

```python
@dataclass(frozen=True, slots=True)
class Opportunity:
    id: str
    title: str
```

### 10. Exhaustive Pattern Matching

No `default`/`_` cases on discriminated unions. Every variant must be handled explicitly.

```python
match status:
    case Sent(): return "Sent"
    case NoResponse(): return "Awaiting Response"
    case Replied(): return "Replied"
    # If you add a new variant, add a case here or the test catches it
```

## Naming Conventions

- **Entities**: `Opportunity`, `Application`, `CoverLetter` (PascalCase, singular)
- **IDs**: `opportunity_id`, `application_id` (snake_case, suffixed with `_id`)
- **Tables**: `opportunities`, `applications`, `cover_letters` (plural snake_case)
- **Functions**: `compute_match_score`, `evaluate_hard_filters` (snake_case, verb-first)
- **Types**: `ApplicationStatus`, `EmailIntent` (PascalCase, descriptive)

## File Structure

```
ausbildung_automator/
├── adapters/          # Source adapters (one per Source)
│   ├── __init__.py
│   ├── base.py        # ScraperAdapter ABC
│   ├── arbeitsagentur.py
│   ├── stepstone.py
│   └── ausbildung_de.py
├── core/              # Pure business logic
│   ├── scoring.py
│   ├── filtering.py
│   └── normalization.py
├── generation/        # AI text generation
│   ├── providers.py
│   └── templates.py
├── outbound/          # Email sending
│   ├── dispatcher.py
│   └── throttler.py
├── models/            # SQLAlchemy models
│   ├── opportunity.py
│   ├── application.py
│   └── cover_letter.py
├── api/               # FastAPI routes
│   └── routes.py
└── tests/
    ├── fixtures/      # Raw HTML/JSON for parser tests
    ├── test_scoring.py
    ├── test_filtering.py
    └── test_adapters.py
```

## Testing Rules

- **Scoring tests**: Assert pure functions with known inputs/outputs. No mocks.
- **Adapter tests**: Load fixture HTML/JSON, assert parsed output matches expected Opportunity fields.
- **Dispatcher tests**: Mock Gmail API at HTTP boundary, assert throttling + approval gating.
- **No mock-of-internals**: Mock ABCs, not concrete implementations.
- **Exhaustive coverage**: Every discriminated union variant has at least one test case.

## What NOT to Do

- `status: string` or `status: Optional[str]` — use discriminated union
- `id: str` or `id: int` — use branded type
- `for x in items: results.append(x)` — use generator
- `try: ... finally: session.close()` — use context manager
- `import ConcreteClass` in business code — use ABC
- `time.sleep(45)` in business function — use `@throttle` decorator
- `match x: case _: ...` — exhaustive cases, no wildcard
- `dataclass(frozen=False)` — frozen=True by default
- God-class with 20 methods — split by responsibility
- Comments explaining what code does — write self-documenting code instead
