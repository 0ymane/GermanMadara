# Explicit human approval before every outbound message — no auto-send

Every outbound email (Cover Letter, Follow-up, Thank-you, Inquiry) requires a discrete user-approval event before sending. No outbound message is sent automatically, even if throttled.

This extends ADR-0012 (Gmail throttling) and ADR-0011 (no Playwright form-filling). The throttling controls pace; this ADR controls authorization. They are separate concerns.

The reasoning: automatic high-volume submissions are a poor product foundation. A wrong or fabricated statement in an application has real consequences for the user. Given the user is a minor (16-19 year old) whose applications are sent under their name, every send must be a deliberate human action.

The Correspondence state machine must include an explicit `approved` state that a human, not a timer, transitions:

```
generate → draft → [user reviews/edits] → approved → [system sends] → sent
```

The `approved` state is the seam where human judgment lives. The system never transitions from `draft` to `sent` directly. The user must explicitly click "Approve & Send" (or similar) for every outbound message.

This applies to:
- Cover Letters (already covered in Q6 letter approval)
- Follow-up emails (currently draft-and-approve per Q6, now explicitly enforced)
- Thank-you emails
- Status inquiry emails

The outbound dispatcher (ADR-0012) only processes emails that have been approved. It is a rate limiter, not an authorization layer.
