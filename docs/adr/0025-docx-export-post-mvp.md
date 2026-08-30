# DOCX export — deferred to post-MVP

DOCX export is not in MVP scope. PDF via Typst is the primary output format.

The reasoning: German employers sometimes want an editable Word file, not just PDF. This is a real regional consideration flagged by research. However, adding DOCX generation requires either:
- A Python DOCX library (python-docx) — lower quality output, hard to match DIN 5008 precisely
- Typst-to-DOCX conversion — not natively supported by Typst yet
- A secondary template engine — more complexity for a secondary use case

Typst remains the right call for PDF generation per ADR-0010. DOCX is a post-MVP addition if user demand materializes.

If DOCX is added later, it should be a separate export button in the letter approval UI, not a replacement for PDF. The Cover Letter entity already has version history (ADR-0020), so adding a DOCX export just means generating a new output format from the same content, not a new lifecycle.
