# 04: Opportunity Data Display

**What to build:** The user sees the actual scraped results. The mock data in the main application stage is replaced with an `OpportunityList` component that reads the newly populated data from the backend and displays the real Ausbildung opportunities in the UI grid.

**Blocked by:** 03-scrape-trigger

**Status:** ready-for-agent

- [ ] Create `GET /api/opportunities` backend endpoint returning populated opportunity rows (optional `?source=` filter)
- [ ] Add `opportunities` IPC channel to `frontend/electron/preload.ts` and `frontend/electron/main.ts`
- [ ] Create `OpportunityList` React component that renders the fetched results in a grid
- [ ] Replace `SAMPLE_OPPORTUNITIES` mock data in `App.tsx` with the `OpportunityList` component
- [ ] Wire the completion of a scrape job (from Ticket 3) to trigger a refresh of the `OpportunityList` data
