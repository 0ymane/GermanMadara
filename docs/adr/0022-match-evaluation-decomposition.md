# Match evaluation decomposition — not a single scalar score

The Match Score is decomposed into three layers, not a single opaque number:

1. **Deterministic rules** — Binary pass/fail from Hard Filters (city, salary, Führerschein, Schulabschluss). Decided before any LLM runs. These are the "knock-out" criteria.

2. **Model score** — LLM-evaluated soft fit (skill evidence, preference alignment, title similarity). Produced by the AI on survivors of step 1. This is the "how good is this match" signal.

3. **User override** — The user can manually adjust the score or flag/mark an Opportunity. This is the "I know better than the algorithm" escape hatch.

Implementation: Replace the single `match_score` field on Opportunity with a structured evaluation:

```sql
CREATE TABLE match_evaluations (
    id UUID PRIMARY KEY,
    opportunity_id UUID REFERENCES opportunities(id),
    criteria_profile_id UUID REFERENCES criteria_profiles(id),
    rule_score NUMERIC,               -- 0 or 1 (pass/fail Hard Filters)
    rule_details JSONB,               -- which filters passed/failed
    model_score NUMERIC,              -- 0-100 from LLM
    model_explanation TEXT,           -- LLM's reasoning (German)
    user_override NUMERIC,            -- nullable, user's manual adjustment
    user_notes TEXT,                  -- why user overrode
    final_score NUMERIC,              -- computed: weighted combination
    scored_at TIMESTAMP DEFAULT now()
);
```

Benefits:
- **Show your work**: User can see "this scored 80% because: city matched (+), salary matched (+), but company size didn't match (-)"
- **Debugging**: When scoring feels wrong, you can see which layer produced the discrepancy
- **Trust**: First-time users deciding whether to pay need to see the algorithm isn't random
- **Tuning**: You can adjust weights per layer without retraining the whole system

Default weights (starting point from research):
- Must-have fit (deterministic): 0.35
- Skill evidence (model): 0.25
- Location proximity (deterministic): 0.15
- Preference alignment (model): 0.15
- Recency (deterministic): 0.10

These are configurable per Criteria Profile, not hardcoded.
