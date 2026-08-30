# scrapling + curl_ffi for web scraping

We chose scrapling and curl_ffi as the Python scraping stack, rejecting Playwright which was used in AutomatoPro.

. The concrete reasons: Playwright's browser automation is heavy for scraping tasks that can be solved with HTTP requests + HTML state extraction. Playwright bundles its own Chromium, which is a large dependency and creates anti-detection fingerprinting issues.

curl_ffi handles direct HTTP with TLS fingerprint impersonation (critical for Indeed's DataDome protection). scrapling provides anti-detection Playwright wrapping when JavaScript rendering is truly needed (Stepstone's React hydration state).

Each source has a specific strategy: Arbeitsagentur via curl_cffi direct API (REST endpoint), Stepstone via curl_cffi + scrapling `__NEXT_DATA__` extraction, Indeed via curl_cffi + scrapling `window._initialData` extraction.
