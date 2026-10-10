---
labels: ["ready-for-agent"]
---
## Problem Statement

The user needs a way to find Ausbildung opportunities from the Arbeitsagentur platform directly within the application. Currently, there is no integrated mechanism to search for jobs on this platform, scrape the data, normalize it, and present the results in the desktop UI.

## Solution

Build the first working scraper targeting the Arbeitsagentur platform. The user will be provided with a React UI where they can input a job title and city, click "Search", and view a list of resulting Ausbildung opportunities containing the job title, company, city, and salary. The backend will use `curl_cffi` to call the Arbeitsagentur REST API, paginate through the results, normalize them into a standard Opportunity schema, and store them in a local SQLite database. 

## User Stories

1. As a user, I want to see a search form with job title and city inputs on the main UI, so that I can specify what kind of Ausbildung I am looking for and where.
2. As a user, I want to click a "Search" button, so that I can initiate a search for Ausbildung opportunities on Arbeitsagentur.
3. As a user, I want to see a loading indicator while the search is running, so that I know the system is actively fetching data.
4. As a user, I want to see the search results in a list containing the job title, company name, city, and salary, so that I can quickly evaluate the opportunities.
5. As a system administrator, I want the system to use the Arbeitsagentur REST API with the `angebotsart=4` filter and `X-API-Key: jobboerse-jobsuche`, so that it correctly retrieves Ausbildung positions.
6. As a system administrator, I want the adapter to paginate through the API results with a 0.3s good-citizen delay, so that we scrape all available opportunities without overloading the API.
7. As a system, I want to normalize the scraped results into the shared Opportunity schema and deduplicate them using `source_url` (based on `referenznummer`), so that the data is consistent and clean.
8. As a developer, I want to store the raw API response payloads per Opportunity (per ADR-0019), so that I can easily debug data parsing issues later.
9. As a system, I want to persist the Scrape Job status (pending, running, completed, or failed) to SQLite, so that we can track the progress and history of scraping jobs.
10. As a user, I want to see the source health (ok, timeout, error) displayed in the UI, so that I know if the Arbeitsagentur scraper is functioning correctly.
11. As a system administrator, I want to log a `scrape_completed` audit event containing the source, result count, and duration, so that we have observability over the scraping operations.
12. As a user, I want the system to handle API timeouts, empty results, or malformed responses gracefully without crashing, so that the application remains stable even when the source is unreliable.

## Implementation Decisions

- **Modules Built/Modified:**
  - React UI Components (Search form, opportunity list, source health indicator)
  - FastAPI Endpoints (Search endpoint to trigger the Scrape Job)
  - Adapters (`ArbeitsagenturAdapter` using `curl_cffi`)
  - Database Models (Opportunity schema, Scrape Job status tracking)
- **API Contracts:** 
  - The scraper will target the Arbeitsagentur REST API.
  - Required headers: `X-API-Key: jobboerse-jobsuche`.
  - Required parameters: `angebotsart=4` (to filter for Ausbildungen).
- **Architecture:** 
  - The adapter will paginate until `len(ergebnisliste) < size`.
  - Data normalization will map the source API fields to the internal `Opportunity` fields: `job_title`, `company_name`, `city`, `zip`, `salary_min`, `salary_max`, `contract_duration`, `source_url`, `scraped_at`, and `raw_description`.
  - Raw JSON responses from the API will be persisted for debugging (ADR-0019).
  - Deduplication will happen at the database level using `source_url`.
- **Throttling:** 0.3-second delay between requests to be a good citizen.
- **Error Handling:** Graceful degradation for API timeouts and invalid payloads.

## Testing Decisions

- A good test verifies the external behavior without being coupled to the implementation details of the scraper.
- **Modules to be tested:** 
  - `ArbeitsagenturAdapter` parsing logic.
  - Opportunity schema validation.
  - Error handling for network requests.
- **Prior Art/Approaches:**
  - Use fixture-based tests for the parser: saved Arbeitsagentur JSON response should yield the expected normalized Opportunity fields.
  - Contract schema testing: ensure adapter output matches the `Opportunity` schema with all required fields present and of correct types.
  - Mock network errors (timeouts, empty results, malformed JSON) to ensure the system degrades gracefully and doesn't crash.

## Out of Scope

- Scraping from other job boards (e.g., StepStone, Indeed).
- Advanced filtering options beyond job title and city (e.g., remote, specific contract durations).
- Implementing the actual application or sending of cover letters.
- User accounts and authentication.

## Further Notes

- It's crucial that the `X-API-Key` is kept up to date or at least documented where to find it if it changes.
- The use of `curl_cffi` is specifically to bypass potential basic TLS/HTTP fingerprinting blocks that `requests` or `httpx` might hit on government/job sites.
