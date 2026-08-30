# Typst for DIN 5008 PDF generation

We chose Typst for generating DIN 5008 formatted Cover Letter PDFs, rejecting HTML/CSS → Playwright PDF rendering and ReportLab (which AutomatoPro used).

Playwright-based PDF rendering was rejected because it would bundle a headless Chromium instance, bloating the installer and contradicting our per-user, no-admin-rights distribution strategy. It also reopens the "Playwright is shit" tension in a different subsystem — we explicitly excluded Playwright from scraping; reintroducing it for PDFs would be architecturally inconsistent.

ReportLab was rejected because it's low-level and produces ugly output without significant effort. DIN 5008 compliance (margins, address block placement, folding marks, typography) requires precise layout that ReportLab can do but doesn't make easy.

Typst is a modern typesetting system with code-like templates. Advantages:
- Declarative, testable templates (version-controlled, diffable)
- Native DIN 5008 compliance achievable with proper template design
- No bundled browser — compiles to PDF directly
- Small binary, no runtime dependencies

Trade-off: template changes are a developer task (Typst syntax, not visual drag-and-drop). This is acceptable for a small team where templates are stable after initial design.

The Typst template file is a static asset bundled with the PyInstaller binary. User-customizable fields (name, address, phone, email) are injected as variables at compile time.
