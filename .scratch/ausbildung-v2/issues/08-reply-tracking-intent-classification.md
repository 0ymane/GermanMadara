# 08: Reply tracking + email Intent classification

**What to build:** Automatic detection and classification of email replies. The system polls Gmail threads linked to Applications (via the Thread ID captured when the Cover Letter was sent). When a new reply is detected, the LLM classifies its Intent: rejection, interview_invite, generic_ack, offer, or unclear. High-confidence classifications (above a configurable threshold) suggest a status transition to the user, who confirms or overrides. On confirmation, the Application status updates and a `correspondence` row (type=received) is created. Status History records the trigger as "system" with a reference to the source email. Low-confidence classifications are flagged for manual review. The communication log shows all sent and received emails per Application.

**Blocked by:** 07 (Application status tracking + state machine).

**Status:** ready-for-agent

- [ ] System polls Gmail API for new messages in threads linked to Applications
- [ ] Thread ID stored on Application when Cover Letter email is sent (from ticket 06)
- [ ] New reply detected → email body extracted and sanitized
- [ ] LLM classifies Intent: rejection, interview_invite, generic_ack, offer, unclear
- [ ] Classification includes a confidence score (0.0–1.0)
- [ ] High-confidence match (≥ threshold): UI shows suggested status transition (e.g., "This looks like an interview invite — update status?")
- [ ] User confirms → Application status updated via state machine (changed_by = "system", source_email_id set)
- [ ] User overrides → manually sets the correct status
- [ ] Low-confidence match (< threshold): flagged for manual classification in UI
- [ ] `correspondence` row created for each received email: type=received, intent, confidence, application_id
- [ ] React UI: communication log per Application showing all sent and received emails chronologically
- [ ] Intent → status mapping: rejection → Rejected, interview_invite → Interview, offer → Offer, generic_ack → Replied
- [ ] `status_changed` audit event logged with triggered_by = source email reference
- [ ] Test (mock Gmail thread + mock LLM): reply detected → classified → status suggested
- [ ] Test: high-confidence classification auto-suggests correct status transition
- [ ] Test: low-confidence classification does not auto-update (flagged for review)
- [ ] Test: user override records changed_by = "user"
