# 10: Thank-you Correspondence after Interview

**What to build:** Thank-you email drafting triggered by Interview status. When an Application's status transitions to "Interview", the system drafts a Thank-you email using interview context + prior correspondence as input. Same draft-and-approve flow as Follow-ups: user reviews, edits, approves before send. Sent through the same Outbound Dispatcher. Multiple Thank-yous possible per Application (one per interview round). `correspondence` row type=thank_you.

**Blocked by:** 08 (Reply tracking + email Intent classification).

**Status:** ready-for-agent

- [ ] When Application status transitions to "Interview", a Thank-you draft is generated
- [ ] LLM generates Thank-you using: interview context (date, interviewer name if known), prior correspondence, Opportunity details
- [ ] `correspondence` row created: type=thank_you, status=draft, application_id
- [ ] `document_versions` row created for the Thank-you text
- [ ] Thank-you appears in the "Pending Follow-ups" view (or a combined "Pending Correspondence" view)
- [ ] User can review/edit/approve the Thank-you
- [ ] Approved Thank-you sent through Outbound Dispatcher
- [ ] Multiple Thank-yous per Application supported (one per interview round)
- [ ] Thank-you draft lifecycle: generate → draft → [user reviews/edits] → approved → [system sends] → sent
- [ ] `document_generated` and `document_sent` audit events logged
- [ ] Test: Thank-you drafted when status becomes "Interview"
- [ ] Test: Thank-you not drafted for other status transitions
- [ ] Test: multiple Thank-yous allowed for the same Application
- [ ] Test: same approval-gating and throttling as Cover Letters and Follow-ups
