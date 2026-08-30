# Raw source payload snapshot on every Opportunity

Store the raw scraped HTML or JSON alongside the parsed fields, not just the parsed result.

When a site changes layout and the parser breaks, the raw snapshot from before the break is what enables debugging against a fixture instead of guessing. Without it, you're reverse-engineering a site you can no longer access in its previous state.

Implementation: Every Opportunity row includes a `raw_payload` field (JSONB or TEXT) containing the full scraped response. For Arbeitsagentur, this is the API JSON response. For Stepstone/Ausbildung.de, this is the raw HTML or the extracted JSON blob.

The raw payload is write-once. It is never updated after initial scrape. It is the primary source for fixture creation (ADR-0018) and parser debugging.

Storage cost: ~10-50KB per Opportunity (HTML) or ~5-15KB (JSON). For a typical scrape of 200 Opportunities, that's 2-10MB. Negligible for a desktop SQLite database.
