# Audit event table — every action logged

Every extraction, scoring decision, document generation, and send/approval action is recorded in an immutable audit_event table.

This is not observability or logging. This is a trust requirement. The user is a minor (16-19 year old) whose job applications are sent under their name. If a user or their parent disputes "I never approved that email being sent," this is the record.

Implementation:

```sql
CREATE TABLE audit_events (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL,
    event_type TEXT NOT NULL,          -- see enum below
    entity_type TEXT,                  -- 'opportunity', 'application', 'cover_letter', etc.
    entity_id UUID,
    metadata JSONB,                   -- event-specific details
    actor TEXT NOT NULL,              -- 'user' or 'system'
    created_at TIMESTAMP DEFAULT now()
);
```

Event types:
- `scrape_completed` — Source, result count, duration
- `scoring_completed` — Opportunity count, profile used, filter stats
- `document_generated` — Entity type, provider, model, was_fallback
- `document_edited` — Entity type, version number, edit distance
- `document_approved` — Entity type, version number (user action)
- `document_sent` — Entity type, provider, message_id (system action)
- `status_changed` — Application, from_status, to_status, triggered_by
- `follow_up_scheduled` — Application, scheduled_date
- `follow_up_sent` — Application, correspondence_id
- `login` — User authenticated
- `subscription_changed` — Tier, from, to

The audit_events table is append-only. No updates, no deletes. It is the single source of truth for "what happened and when."

This is closer to a legal record than an application log. Treat it accordingly.
