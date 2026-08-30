# 06: Send approved Cover Letter via Gmail API

**What to build:** The first real send. User reviews a Cover Letter, clicks "Approve & Send". The Cover Letter's status transitions from `draft` → `approved` → `sent`. The Outbound Dispatcher sends the email via Gmail API with the Typst-rendered PDF attached. The dispatcher enforces anti-lockdown throttling: 45s floor + 5–18s jitter between sends, daily cap (500 free / 2000 Workspace), 2.5min cooldown every 12 emails, 5min backoff on 429 (ADR-0012, ADR-0013). No email sends without explicit human approval (ADR-0023). An Application record is created when the email is sent (not when the letter is generated). `document_approved`, `document_sent`, and `scrape_completed` audit events logged. Every email passes through the single Outbound Dispatcher — no entity gets special treatment.

**Blocked by:** 04b (Render Cover Letter to DIN 5008 PDF via Typst), 05 (Gmail OAuth2 flow).

**Status:** ready-for-agent

- [ ] React UI: "Approve & Send" button on Cover Letters in `draft` status
- [ ] Clicking "Approve" transitions Cover Letter status: draft → approved
- [ ] `document_approved` audit event logged (actor: user)
- [ ] Approved Cover Letter queued for the Outbound Dispatcher
- [ ] Outbound Dispatcher sends via Gmail API: subject, body text, PDF attachment
- [ ] Dispatcher enforces 45s floor + 5–18s random jitter between any two sends
- [ ] Dispatcher enforces daily cap (configurable, default 500)
- [ ] Dispatcher enforces 2.5min cooldown every 12 emails (micro-batching)
- [ ] Dispatcher detects 429/rate-limit response → pauses all outbound + notifies user
- [ ] Dispatcher enforces warm-up ramp for new/idle accounts
- [ ] Cover Letter status transitions: approved → sent (after successful Gmail API response)
- [ ] `document_sent` audit event logged (actor: system, includes Gmail message_id)
- [ ] Application record created in `applications` table when email is sent (FK to Opportunity)
- [ ] Application initial status set to "Sent"
- [ ] Unapproved emails rejected by dispatcher (never sent)
- [ ] Gmail rate-limit notification shown in React UI
- [ ] Test (dispatcher seam): 45s floor enforced between sends (mocked clock)
- [ ] Test (dispatcher seam): unapproved email rejected
- [ ] Test (dispatcher seam): 429 response triggers cooldown mode
- [ ] Test (dispatcher seam): every send creates `audit_events` row
- [ ] Test (dispatcher seam): same email sent twice → only one send (idempotency)
- [ ] Test: Application record created with status "Sent" after successful send
