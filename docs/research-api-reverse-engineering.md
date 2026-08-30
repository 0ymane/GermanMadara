# Research: Bypassing DOM Slowness on Stepstone.de and Indeed.de

This document summarizes findings on how to extract structured data directly from the target job boards to avoid the extreme CPU and memory overhead of rendering the DOM in a headless browser like Playwright.

## 1. Stepstone.de (Next.js Architecture)

Stepstone is built using Next.js. This is advantageous because Next.js applications typically ship their initial server-rendered state as a massive JSON blob embedded directly in the HTML. 

### Method: Hydration State Extraction (`__NEXT_DATA__`)
Instead of letting a browser execute JavaScript to render the page, we can fetch the raw HTML and extract the JSON payload.

- **Classic Next.js (Pages Router):** Look for the `<script id="__NEXT_DATA__" type="application/json">` tag. This contains the exact JSON state used to render the page, including job lists, pagination, and detailed job descriptions.
- **Modern Next.js (App Router):** Stepstone may be migrating to the App Router. If `__NEXT_DATA__` is missing, look for `<script>` tags containing `self.__next_f.push(...)`. This is Next.js streaming Server Components data. It requires parsing an array of stringified JSON chunks, but still bypasses DOM rendering entirely.

**Implementation:** Use `curl_cffi` to fetch the HTML, then use `scrapling` (or `lxml`) to extract the `<script>` tag and parse the JSON.

## 2. Indeed.de (React + DataDome)

Indeed is significantly harder due to its aggressive anti-bot protections (DataDome, Cloudflare) and complex frontend architecture. They officially retired their public Publisher API in 2024.

### Method A: Internal State Extraction (`window._initialData`)
Like Stepstone, Indeed often embeds the hydration state in the initial HTML payload.
- Search the HTML source for script tags containing `window._initialData` or `mosaic-provider` JSON blocks.
- **Limitation:** Indeed heavily obfuscates and frequently changes the shape of this JSON. You will still need TLS impersonation (`curl_cffi`) to get the HTML in the first place, as DataDome will block standard `requests` signatures.

### Method B: Mobile API Interception (GraphQL / Internal REST)
To completely bypass HTML, one would have to reverse engineer Indeed's mobile app or internal GraphQL endpoints.
- **How it's done:** Security researchers use MITM (Man-in-the-Middle) proxies (like Charles or Burp Suite) combined with SSL pinning bypasses on an Android emulator to intercept the mobile app's traffic.
- **The Catch:** Indeed protects these internal endpoints with complex, rotating cryptographic signatures in the headers. If your Python script cannot generate the correct signature, the API will return a 403 Forbidden. This makes direct API reverse-engineering incredibly brittle.

## 3. Arbeitsagentur (Public API)

Arbeitsagentur is the easiest target. They maintain a public-facing REST API (`rest.arbeitsagentur.de`) intended for their own frontend and partners.
- **Method:** No reverse engineering required. Simply inspect the Network tab in DevTools when running a search on their site, and you can call their JSON API directly using standard HTTP requests.

---

## Conclusion & Architecture Confirmation

The research confirms that our architectural decision in **ADR-0002** is the optimal path:
1. We cannot rely on direct internal APIs for Indeed due to cryptographic signatures.
2. We *can* completely bypass DOM rendering by extracting hydration state JSON (`__NEXT_DATA__` and `window._initialData`) from the raw HTML.
3. Therefore, using `curl_cffi` (for TLS impersonation to bypass passive bot checks) combined with `scrapling` (to instantly rip the JSON blobs out of the HTML without rendering JS) is the fastest, most stable, and most memory-efficient approach.
