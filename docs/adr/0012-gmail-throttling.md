# Gmail anti-lockdown throttling — load-bearing safety constraint

Gmail anti-lockdown throttling is not a nice-to-have or an optimization. It is a safety constraint on the entire outbound correspondence subsystem, at the same level of seriousness as "don't submit malformed applications" (ADR-0011).

A Gmail-banned account is the worst possible failure for user trust. It doesn't just break a feature — it can lock a user out of their own email. For a freemium/subscription product that depends on users trusting it with their real job search, this is an existential risk.

Throttling requirements:
- **Floor between sends**: 45 seconds minimum between any two outbound emails. Jitter added to avoid pattern detection.
- **Daily cap**: configurable per user, default to Gmail's published limits (~500/day for free accounts, ~2000/day for Workspace).
- **Micro-batching**: group multiple sends (e.g., 5 applications) with enforced delays between each, not burst-sending.
- **Cooldown detection**: if Gmail returns 429 or account-suspension signals, immediately pause all outbound and notify user.
- **Warm-up**: new accounts or accounts that haven't sent volume in a while should ramp gradually, not burst.

This throttling lives in the outbound dispatcher, not in individual senders. Every email (Cover Letter, Follow-up, Thank-you, Inquiry) passes through the same throttled dispatcher. No entity gets special treatment.

The dispatcher is the single point of enforcement — it is the seam where send-rate policy lives, and it is the only place that should know about timing constraints.
