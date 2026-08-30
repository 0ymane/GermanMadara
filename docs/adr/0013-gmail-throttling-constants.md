# Gmail throttling constants — stolen from Zugzwang research

Concrete tunable constants for the outbound dispatcher, sourced from Zugzwang's production experience with Gmail anti-lockdown:

- **Floor between sends**: 45 seconds minimum
- **Jitter**: +5-18 seconds random added to floor (avoids pattern detection)
- **Cooldown**: 2.5 minute pause every 12 emails sent
- **Backoff on throttle**: 5 minutes if Gmail returns 429 or throttle signal

These are production-tested numbers, not theoretical. Implement in our own outbound dispatcher (not Zugzwang's code — we don't need the PySide6/browser-automation baggage).

The dispatcher is the single seam for all outbound email (Cover Letter, Follow-up, Thank-you, Inquiry). No entity gets special treatment. Per ADR-0012, this is a load-bearing safety constraint, not an optimization.
