# Entity State Diagram — Ausbildung Automator v2

```
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│                                    SCRAPING LAYER                                       │
│                                                                                         │
│  Source ──(scrapes)──→ Opportunity                                                      │
│                         │                                                               │
│                         │ scraped_at, source_url (dedup key), raw_data                  │
│                         │                                                               │
│                         ▼                                                               │
│                     [Scoring Pipeline]                                                   │
│                         │                                                               │
│                         │ Hard Filters → Soft Scores → Match Score stored                │
│                         ▼                                                               │
│                     Opportunity (scored)                                                │
│                         │                                                               │
│                         │ criteria_profile_id (which profile scored this)                │
│                         │ match_score (static, never recomputed)                        │
└─────────────────────────┼───────────────────────────────────────────────────────────────┘
                          │
                          │ User reviews scored Opportunities
                          │
                          │ ┌─── No Application row exists ──→ "not yet applied" (absence)
                          │ │
                          ▼ ▼
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│                                   APPLICATION LAYER                                     │
│                                                                                         │
│  Opportunity ──(user applies)──→ Application                                            │
│                                    │                                                    │
│                                    │ current_status (exactly one active)                 │
│                                    │ date_applied                                       │
│                                    │                                                    │
│                                    ▼                                                    │
│                              ┌─────────┐                                                │
│                              │  Sent   │ ← initial status                               │
│                              └────┬────┘                                                │
│                                   │                                                     │
│                    ┌──────────────┼──────────────┐                                      │
│                    ▼              ▼              ▼                                      │
│              ┌──────────┐  ┌──────────┐  ┌──────────┐                                  │
│              │No Response│  │ Replied  │  │Withdrawn │ ← manual                         │
│              └─────┬────┘  └─────┬────┘  └──────────┘                                  │
│                    │             │                                                      │
│                    │      ┌──────┴───────┐                                              │
│                    │      ▼              ▼                                              │
│                    │ ┌──────────┐  ┌──────────┐                                        │
│                    │ │Interview │  │ Rejected │                                         │
│                    │ └────┬─────┘  └──────────┘                                        │
│                    │      │                                                             │
│                    │      ├──────────→ ┌──────────┐                                    │
│                    │      │            │  Offer   │                                    │
│                    │      │            └──────────┘                                    │
│                    │      │                                                             │
│                    │      └──→ (continues to Offer or Rejected)                        │
│                    │                                                                    │
│                    │ (user can manually set Withdrawn at any point before Replied)      │
└────────────────────┼────────────────────────────────────────────────────────────────────┘
                     │
                     │ Application.id referenced by:
                     │
         ┌───────────┼───────────────────────────────┐
         │           │                               │
         ▼           ▼                               ▼
┌──────────────┐  ┌──────────────┐          ┌──────────────┐
│ Cover Letter │  │ Correspondence│          │ Status History│
│              │  │              │          │              │
│ exactly 1    │  │ 0..N per     │          │ immutable    │
│ per App      │  │ Application  │          │ audit trail  │
│              │  │              │          │              │
│ generate →   │  │ type:        │          │ status:      │
│ edit →       │  │  follow_up   │          │  sent/no_    │
│ approve →    │  │  thank_you   │          │  response/   │
│ send         │  │  inquiry     │          │  replied/    │
│              │  │              │          │  interview/  │
│ draft status │  │ draft status │          │  rejected/   │
│ (draft/approved/              │          │  offer/      │
│  sent)      │  │ (draft/      │          │  withdrawn   │
│              │  │  approved/   │          │              │
│              │  │  sent)       │          │ changed_by:  │
│              │  │              │          │  user/       │
│              │  │ needs:       │          │  system      │
│              │  │  prior cor-  │          │              │
│              │  │  respondence │          │ source_email │
│              │  │  + interview │          │  (nullable)  │
│              │  │  context     │          │              │
└──────────────┘  └──────────────┘          └──────────────┘
```

## Key Relationships

```
Source 1────N Opportunity
Company 1────N Opportunity
Company 1────N Contact
Opportunity 1────0..1 Application     ← presence/absence is "applied" signal
Application 1────1 Cover Letter       ← exactly one per Application
Application 1────N Correspondence     ← zero or more per Application
Application 1────N Status History     ← immutable audit trail
Application 1────N Email              ← sent/received emails
Criteria Profile 1────N Opportunity   ← which profile scored this Opportunity

Source stability tiers:
- Arbeitsagentur (REST API, thin trusting adapter)
- Stepstone.de (HTML/JSON extraction, defensive adapter + fixture tests)
- Ausbildung.de (HTML scraping, defensive adapter + fixture tests)
```

## Cardinality Rules

| Relationship | Cardinality | Enforcement |
|---|---|---|
| Opportunity → Application | 0..1 | At most one Application per Opportunity. UNIQUE constraint on opportunity_id in applications table. |
| Application → Cover Letter | 1:1 | Exactly one Cover Letter per Application. 1:1 FK constraint. |
| Application → Correspondence | 1:N | Zero or more. No unique constraint on application_id in correspondence table. |
| Application → Status History | 1:N | One or more (at least the initial Sent status). |
| Opportunity → Criteria Profile | N:1 | Each scored Opportunity references the profile that scored it. |

## Draft Lifecycle by Entity

**Cover Letter draft lifecycle:**
```
generate → edit (in-app side-by-side) → approve → send → attached to Application
```
Exactly one per Application. State: draft → approved → sent.

**Correspondence draft lifecycle:**
```
generate → edit → approve → send
```
Zero or more per Application. State: draft → approved → sent. Each type (follow-up, thank-you, inquiry) has different generation inputs and prompts.

## Follow-up Timing

```
Application.date_applied ──→ +7 days ──→ Follow-up scheduled
                                      │
Application.last_contact_date ──→ +7 days ──→ Follow-up scheduled
                                                (overrides if contact happened)
```

`last_contact_date` is updated when:
- A reply is received (from email classification)
- A follow-up is sent
- The user manually records a contact (phone call, in-person meeting)

## Outbound Dispatcher (Safety Seam)

All outbound emails pass through a single throttled dispatcher:

```
Cover Letter ──┐
               │
Follow-up ─────┤──→ Outbound Dispatcher ──→ Gmail API
               │    │
Thank-you ─────┤    ├─ 45s floor between sends
               │    ├─ Daily cap (500 free / 2000 Workspace)
Inquiry ───────┘    ├─ Micro-batching with jitter
                    ├─ Cooldown detection (429 → pause + notify)
                    └─ Warm-up ramp for new accounts
```

No entity gets special treatment. Every email passes through the same throttle.
