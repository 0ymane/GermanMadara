# Source health monitoring — stolen from PBP research

Each scraping Source has a health status surfaced to the user: ok / timeout / error.

This is low-cost to implement and high-value for user trust. When Stepstone's HTML extraction breaks (likely, per ADR-0009 — it's an implementation detail, not a contract), showing "Stepstone: temporarily unavailable" beats a silent zero-results return.

Health status is stored per-Source and updated on every Scrape Job:
- **ok**: scrape completed successfully
- **timeout**: scrape exceeded time limit (transient, retry later)
- **error**: scrape failed with a non-transient error (parser broken, site changed)

The UI displays source health prominently. Users can see which sources are working before they start a scrape. This manages expectations and reduces support burden ("why am I getting zero results?" → "Stepstone is currently down, Arbeitsagentur is working").

Health status resets to ok on the next successful scrape. No persistent degradation — if it works once, it's fine until it breaks again.
