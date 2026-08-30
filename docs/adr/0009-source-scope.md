# Source scope — Arbeitsagentur + Stepstone + Ausbildung.de (no Indeed)

We replaced Indeed with Ausbildung.de as the third scraping source.

Indeed was dropped because its anti-bot posture is aggressive and gets more aggressive over time. Every fix has a shrinking half-life — building a scraper against it is a maintenance war with no winning endgame. Ausbildung.de is a cleaner trade: it's Ausbildung-specific (better signal-to-noise than a generic board for our exact use case) and offers higher-value domain data.

However, the three sources have different stability profiles, and the scraper abstraction must reflect that:

- **Arbeitsagentur**: Published REST API (`rest.arbeitsagentur.de`), documented, versioned. Breaks are announced. Deserves a thin, trusting adapter with minimal defensive code.
- **Stepstone.de**: HTML/JSON extraction by convenience (`__NEXT_DATA__`), not by contract. A frontend framework migration or bundling change can silently kill this access path with zero warning. Deserves defensive fixture-based testing.
- **Ausbildung.de**: HTML scraping (infinite scroll, dynamic rendering). Same fragility as Stepstone. Deserves defensive fixture-based testing.

The scraper abstraction layer should not assume all sources have equally stable access patterns. Source-specific adapters should be written with the appropriate level of defensiveness for their actual reliability, not a one-size-fits-all approach.
