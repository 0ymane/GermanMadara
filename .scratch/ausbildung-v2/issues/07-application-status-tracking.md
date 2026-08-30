# 07: Application status tracking + state machine

**What to build:** The Application lifecycle dashboard. After a Cover Letter is sent (ticket 06), the Application exists with status "Sent". The status state machine enforces valid transitions: Sent → No Response, Sent → Replied, Sent → Withdrawn; No Response → Replied, No Response → Withdrawn; Replied → Interview, Replied → Rejected; Interview → Offer, Interview → Rejected (ADR-0008). Invalid transitions are rejected. User can manually change status (e.g., after a phone call). Every transition creates an immutable `status_history` row recording: from_status, to_status, changed_by (user/system), triggered_by_email (nullable), timestamp. Dashboard shows all Applications grouped by status, sorted by "waiting longest" within each group. "Not yet applied" is the absence of an Application row, not a status value.

**Blocked by:** 06 (Send approved Cover Letter via Gmail API).

**Status:** ready-for-agent

- [ ] React UI: Application dashboard showing all Applications grouped by status
- [ ] Status columns/sections: Sent, No Response, Replied, Interview, Rejected, Offer, Withdrawn
- [ ] Within each status group, Applications sorted by date (longest-waiting first)
- [ ] User can manually change an Application's status via dropdown or buttons
- [ ] State machine enforces valid transitions (invalid transitions rejected with error message)
- [ ] Valid transitions: Sent → {No Response, Replied, Withdrawn}; No Response → {Replied, Withdrawn}; Replied → {Interview, Rejected}; Interview → {Offer, Rejected}; Withdrawn is terminal (no outbound transitions)
- [ ] Every transition creates a `status_history` row: application_id, from_status, to_status, changed_by (user/system), source_email_id (nullable), created_at
- [ ] `status_changed` audit event logged with application_id, from_status, to_status, triggered_by
- [ ] Application detail view shows: Opportunity info, Cover Letter (with version history), current status, full status history timeline
- [ ] Opportunities without an Application row shown as "not applied" in the Opportunity list (absence, not a status)
- [ ] Test: state machine rejects invalid transitions (e.g., Sent → Offer directly)
- [ ] Test: state machine accepts all valid transitions
- [ ] Test: every transition creates a `status_history` row
- [ ] Test: manual status change records changed_by = "user"
- [ ] Test: dashboard sorts by longest-waiting within each status group
