# Two-stage scoring with keyword filter before LLM — adapted from job-search-pipeline research

Hard keyword/KO-filter pass before any LLM-based scoring. This is the same logic as geo-triage (ADR-0015) applied more broadly: cheap filter first, expensive LLM only on survivors.

Stage 1 — Keyword filter (O(n), in-memory):
- Check if job title contains any of the user's desired titles (fuzzy match via substring or Levenshtein distance)
- Check if job description contains any deal-breaker keywords (e.g., "Wochenendarbeit", "Schichtarbeit" if user excluded them)
- Check if salary (if listed) meets minimum threshold
- Opportunities that fail any hard keyword check are eliminated

Stage 2 — LLM scoring (O(k) API calls, where k = survivors):
- Only Opportunities that pass Stage 1 proceed to LLM-based scoring
- LLM evaluates the full job description against the user's soft preferences
- Generates a Match Score (0-100) with explanation

This architecture means the LLM only sees Opportunities that already pass basic filters. Cost per scrape is proportional to matching Opportunities, not total scraped. For a typical scrape of 200 Opportunities where 40 pass hard filters, you pay for 40 LLM calls, not 200.
