# Geo-triage before LLM scoring — stolen from job-hunter research

Normalize German locations and filter Opportunities by city/distance BEFORE any LLM-based scoring or letter generation.

This is a cost-control step. LLM calls (for scoring, letter generation, email classification) are the primary per-user cost in the freemium model. Every Opportunity that gets filtered out by a cheap geo-check is one fewer LLM call we pay for.

The pipeline becomes:
1. Scrape raw Opportunities
2. Normalize locations (city names, postal codes → canonical city + coordinates)
3. Hard filter by distance (user's max radius from preferred cities)
4. Only surviving Opportunities proceed to LLM scoring

This saves money at scale and also improves speed — geo-filtering is O(n) over in-memory data, while LLM scoring is O(n) over API calls with network latency.

Implementation: a lookup table of German cities with coordinates (~2,000 cities, sourced from the Ausbildung cities database we already have from AutomatoPro). Distance calculation via Haversine formula. No external API needed.
