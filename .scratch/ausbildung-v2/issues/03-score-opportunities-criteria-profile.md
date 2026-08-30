# 03: Score Opportunities against a Criteria Profile

**What to build:** The scoring pipeline. User creates one or more Criteria Profiles (e.g., "Berlin IT", "Munich Mechanics"), marks one active. Hard Filters (city radius, salary minimum, Führerschein, Schulabschluss level) eliminate non-matching Opportunities before any LLM call (ADR-0017, ADR-0015). Surviving Opportunities receive LLM-evaluated Soft Scores (distance, salary premium, keyword match, title similarity). The decomposed Match Score (rule_score + model_score + final_score) is stored with full "show your work" breakdown: which filters passed/failed, LLM explanation in German, configurable weights per profile (ADR-0022). User can manually override the score and leave notes. Match Scores are static — never recomputed when the profile changes (ADR-0007). A `scoring_completed` audit event is logged.

**Blocked by:** 02 (Scrape and display Arbeitsagentur Opportunities).

**Status:** ready-for-agent

- [ ] React UI: "Criteria Profiles" section where user creates/edits/deletes profiles
- [ ] Profile fields: city, radius_km, salary_minimum, schulabschluss_level, fuehrerschein_required, desired_industries, desired_job_titles, soft_score_weights
- [ ] Multiple profiles supported, one marked active at a time
- [ ] Hard Filters run first (deterministic, no LLM): city within radius, salary >= minimum, Schulabschluss level met, Führerschein satisfied
- [ ] Opportunities failing any Hard Filter are marked as eliminated with reason
- [ ] Geo-triage: location normalization for German cities before distance calculation (ADR-0015)
- [ ] Soft Scores run on Hard Filter survivors via LLM (LiteLLM, single provider for now)
- [ ] Default weights: must-have 0.35, skill evidence 0.25, location 0.15, preferences 0.15, recency 0.10
- [ ] Weights configurable per Criteria Profile
- [ ] `match_evaluations` row created per Opportunity: rule_score, rule_details (JSON), model_score, model_explanation (German), user_override (nullable), user_notes, final_score, criteria_profile_id
- [ ] React UI: each Opportunity shows Match Score with expandable "show your work" (filters passed/failed, LLM explanation)
- [ ] React UI: user can override score and add notes
- [ ] Match Score is static — profile changes do not trigger re-scoring of existing Opportunities
- [ ] `scoring_completed` audit event logged with opportunity count, profile used, filter stats
- [ ] Unit tests: Hard Filters eliminate correctly (pass/fail assertions for each filter type)
- [ ] Unit tests: Soft Score weights produce expected ranking order
- [ ] Unit tests: user override takes precedence in final score
- [ ] Integration test: scored Opportunities appear sorted by final_score in UI
