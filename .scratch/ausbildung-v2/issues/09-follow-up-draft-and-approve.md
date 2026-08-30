# 09: Follow-up draft-and-approve

**What to build:** Automated Follow-up drafting with human approval. When an Application has been in "No Response" status for 7 days (default Cadence, configurable per Application), the system drafts a Follow-up email using prior correspondence + Opportunity context as input (not the original Opportunity data used for Cover Letters — Follow-ups need different inputs). The Follow-up appears in a dedicated "Pending Follow-ups" view. User reviews, edits, and explicitly approves each Follow-up before it's sent through the same Outbound Dispatcher (ADR-0023). User can skip/dismiss a Follow-up. Cadence timer resets when any contact occurs (reply received, follow-up sent, user records offline contact). `follow_up_scheduled` and `follow_up_sent` audit events logged.

**Blocked by:** 08 (Reply tracking + email Intent classification).

**Status:** ready-for-agent

- [ ] System detects Applications in "No Response" status that have exceeded the Cadence (default 7 days from last_contact_date)
- [ ] Cadence configurable per Application (override default 7 days)
- [ ] `last_contact_date` updated when: reply received, follow-up sent, user manually records contact
- [ ] Follow-up draft generated via LLM using: prior correspondence history, Opportunity context, interview notes (if any)
- [ ] `correspondence` row created: type=follow_up, status=draft, application_id
- [ ] `document_versions` row created for the Follow-up text (same versioning as Cover Letters)
- [ ] `follow_up_scheduled` audit event logged
- [ ] React UI: "Pending Follow-ups" view showing all drafted Follow-ups needing attention
- [ ] User can review/edit Follow-up in the editor
- [ ] User can approve Follow-up → sent through Outbound Dispatcher (same throttling as Cover Letters)
- [ ] User can skip/dismiss a Follow-up → removes from pending view, logs dismissal
- [ ] After send: `follow_up_sent` audit event logged, Cadence timer resets
- [ ] Follow-up draft lifecycle: generate → draft → [user reviews/edits] → approved → [system sends] → sent
- [ ] Test: Follow-up drafted after Cadence period expires
- [ ] Test: Cadence timer resets on any contact event
- [ ] Test: configurable per-Application Cadence overrides default
- [ ] Test: unapproved Follow-up cannot be sent
- [ ] Test: Follow-up sent through same Outbound Dispatcher (throttling enforced)
