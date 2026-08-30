# No Playwright for form-filling — email/PDF export only

We do not use Playwright or any browser automation for form-filling on job application portals. Applications are delivered exclusively via email (Gmail API) with attached PDF.

This is not just "brittle so let's avoid it" — it's a safety constraint. Scraping fails safely: you get nothing, you notice, you fix the parser. A broken form-filler can fail unsafely: submitting a malformed or incomplete application under the user's real name to a real employer. That's a catastrophic failure mode with real-world consequences for the user's job search.

Sticking to email/PDF keeps every failure mode recoverable. Worst case: a letter doesn't get sent, not a broken application getting submitted. The user can always retry, always edit, always verify what they're sending before it goes out.

This is consistent with the architectural principle already committed to for scraping: HTTP/JSON extraction over browser automation. Form-filling is strictly harder than scraping and strictly higher-stakes. The same library we rejected for scraping (Playwright) should not be introduced at the point where silent failures have real-world consequences.
