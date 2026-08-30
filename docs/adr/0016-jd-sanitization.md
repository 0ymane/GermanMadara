# JD sanitization before LLM injection — stolen from job-hunter research

Sanitize job posting text before injecting it into LLM prompts. This is a prompt injection defense.

Scraped job postings are untrusted external content. A malicious or malformed posting could contain text designed to manipulate LLM behavior — instructing the model to ignore the user's criteria, generate inappropriate content, or leak system prompt details.

This is a real, not theoretical, risk once you're feeding scraped HTML text into a prompt. It's cheap to add now (strip HTML tags, normalize whitespace, truncate to reasonable length, filter known injection patterns) and expensive to retrofit after an incident.

Sanitization pipeline:
1. Strip all HTML tags (BeautifulSoup get_text)
2. Normalize whitespace (collapse multiple spaces/newlines)
3. Truncate to max length (2,000 chars for scoring, 4,000 for letter generation)
4. Filter known injection patterns (e.g., "ignore previous instructions", "system:", "assistant:")
5. Escape special characters that could break prompt structure

This runs once per Opportunity at scrape time, not on every LLM call. The sanitized text is stored in the Opportunity row and reused for scoring and letter generation.
