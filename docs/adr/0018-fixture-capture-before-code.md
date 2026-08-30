# Capture API inspector fixtures before writing any scraper code or spec

No scraper implementation or detailed API spec for Stepstone.de or Ausbildung.de may be written until raw HTML fixtures and parsed JSON fixtures have been captured from the browser's Network Inspector and saved to the repo.

This is a process gate, not a technical decision. The reasoning:

Stepstone's `__NEXT_DATA__` extraction pattern is inferred from open-source repos, not verified against the live site. The field names, nesting structure, and data shape are猜测. Writing parser code against guessed shapes produces code that silently returns empty results or crashes on missing fields — a failure mode that looks like "it works" until it doesn't.

Ausbildung.de has no confirmed extraction method at all. We don't know if it uses embedded JSON, server-rendered HTML, or XHR API calls. Writing code here is pure speculation.

The fixture capture process:
1. Open Chrome DevTools → Network tab
2. Navigate to the target URL (e.g., stepstone.de/jobs/fachinformatiker/in-berlin)
3. Find the HTML document response (not XHR/fetch)
4. Search the response body for embedded JSON patterns (`__NEXT_DATA__`, `window.__data__`, `mosaic-provider`, etc.)
5. Save the full raw HTML to `docs/fixtures/{source}/search-results.html`
6. Save the extracted JSON blob to `docs/fixtures/{source}/search-results.json`
7. Repeat for job detail pages
8. Parse the JSON and save normalized Opportunity fields to `docs/fixtures/{source}/search-results-normalized.json`

These fixtures become the source of truth for:
- Parser implementation (code matches fixture, not documentation)
- Unit tests (parse fixture → assert expected fields)
- Regression detection (re-capture fixture later, diff against saved version)

Arbeitsagentur is exempt from this gate — its API is documented, public, and verified via curl. The `angebotsart=4` parameter and response shape are confirmed.

This gate lifts once fixtures are captured and verified. At that point, the API reverse-engineering spec (docs/api-reverse-engineering-spec.md) may be updated with confirmed field names, and scraper implementation may begin.
