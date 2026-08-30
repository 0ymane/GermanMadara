# 04a: Generate and edit Cover Letter text

**What to build:** AI-powered Cover Letter generation with in-app editing. User selects a scored Opportunity and clicks "Generate Cover Letter". The system sanitizes the job description (HTML stripping, injection pattern filtering per ADR-0016) before sending it to the AI. LiteLLM (single provider initially) generates a personalized German-language DIN 5008 Cover Letter using the Opportunity details + user profile. The letter appears in a side-by-side editor: Opportunity details and user profile on the left, editable letter on the right. Every generation and edit creates a new version row in `document_versions` (ADR-0020), recording provider, model, edit distance. The user can regenerate with a different prompt or provider. AI usage (provider, model, tokens, cost, was_fallback) is tracked. A `document_generated` audit event is logged. No Application record is created yet — that happens when the email is sent.

**Blocked by:** 03 (Score Opportunities against a Criteria Profile).

**Status:** ready-for-agent

- [ ] React UI: "Generate Cover Letter" button on each scored Opportunity
- [ ] Job description sanitized before LLM injection: HTML stripped, whitespace normalized, truncated to 4000 chars, injection patterns removed (ADR-0016)
- [ ] LiteLLM generates German Cover Letter text using: sanitized JD, Opportunity metadata (title, company, city, salary), user profile (name, address, Schulabschluss, skills, experience)
- [ ] Generated text appears in side-by-side editor (Opportunity + profile on left, editable letter on right)
- [ ] User can edit the letter text in the editor
- [ ] `cover_letters` row created (linked to Opportunity, not yet to an Application)
- [ ] Every generation creates `document_versions` row: version_number=1, content, generated_by_provider, generated_by_model, was_edited=false
- [ ] Every edit creates a new `document_versions` row: incremented version_number, was_edited=true, edit_distance calculated
- [ ] Current version is always the highest version_number for the entity
- [ ] User can regenerate (creates new version, old versions preserved)
- [ ] `ai_usage` row created: provider, model, tokens_in, tokens_out, cost_usd, was_fallback
- [ ] Which provider generated the letter shown in the UI (user story #20)
- [ ] `document_generated` audit event logged with entity type, provider, model, was_fallback
- [ ] `document_edited` audit event logged with entity type, version number, edit distance
- [ ] Unit test: JD sanitization strips HTML, removes injection patterns, respects max length
- [ ] Unit test: version history tracks generations and edits correctly
- [ ] Integration test (mock LLM): generate → edit → versions preserved with correct metadata
