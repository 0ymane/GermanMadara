# 04b: Render Cover Letter to DIN 5008 PDF via Typst

**What to build:** PDF rendering for approved Cover Letters. User clicks "Preview PDF" on a Cover Letter. Typst compiles the letter text + user variables (name, address, phone, email) into a DIN 5008–compliant PDF with proper margins, address block placement, folding marks, and professional typography (ADR-0010). The PDF is downloadable. No Playwright, no ReportLab — Typst binary bundled with PyInstaller. The Typst template is a static asset; user-customizable fields are injected as variables at compile time.

**Blocked by:** 04a (Generate and edit Cover Letter text).

**Status:** ready-for-agent

- [ ] Typst template file created with DIN 5008 layout: correct margins (top 27mm, left 25mm, right 20mm, bottom 16.9mm), address block (45mm from top, 20mm from left), folding marks, date line, subject line, body, closing, signature placeholder
- [ ] Template accepts variables: sender_name, sender_address, sender_phone, sender_email, recipient_name, recipient_company, recipient_address, date, subject, body_text
- [ ] FastAPI endpoint accepts Cover Letter ID, compiles Typst template with variables → returns PDF bytes
- [ ] Typst binary bundled with PyInstaller (no runtime dependency on user's system)
- [ ] React UI: "Preview PDF" button on each Cover Letter
- [ ] PDF rendered in an in-app preview pane or browser PDF viewer
- [ ] "Download PDF" button saves the file to user's chosen location
- [ ] Test: Typst template with sample variables produces a valid PDF (non-zero bytes, PDF header present)
- [ ] Test: DIN 5008 compliance — address block position, margin measurements verifiable in output
- [ ] Test: Unicode/German characters (ä, ö, ü, ß) render correctly in PDF
