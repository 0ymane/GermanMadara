# Compliance — check ToS and robots.txt before building each connector

Before building a scraper connector for any source, check that source's terms of service and robots.txt. Don't treat technical capability (curl_cffi bypassing bot detection, scrapling extracting state) as permission to scrape.

This is a legal exposure question, not just an engineering one. The sources where we're scraping HTML by convenience (Stepstone, Ausbildung.de) rather than a published API (Arbeitsagentur) are the ones where this matters most. "We can technically get past their bot detection" is a different question from "we're allowed to."

Concrete actions per source:

| Source | ToS Check | robots.txt Check | Rate Limit Respect |
|---|---|---|---|
| Arbeitsagentur | Public API with published key — likely permitted | Check robots.txt for API endpoints | 0.3s delay (already committed) |
| Stepstone.de | Check ToS for automated access provisions | Check robots.txt for /jobs paths | 2-4s delay (already committed) |
| Ausbildung.de | Check ToS for automated access provisions | Check robots.txt for /jobs paths | 2-4s delay (already committed) |

If any source's ToS explicitly prohibits automated scraping, that source requires a legal review before implementation. Don't just build it and hope nobody notices.

Rate limiting on the scraping side should reflect the same philosophy as the email-sending side (ADR-0012): respect the target's resources, don't be the reason they add stricter protections, and don't create legal exposure for the product.

This decision is flagged for whoever handles the business/legal side. It is not resolved in code.
