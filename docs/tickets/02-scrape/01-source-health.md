# 01: Source Health Indicator

**What to build:** End-to-end visibility of source health. A new `GET /api/sources` endpoint is exposed over Electron IPC, and a `SourceHealthBadge` React component displays the health status of "Arbeitsagentur" (e.g., ok, timeout, error) in the UI sidebar.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Create `GET /api/sources` backend endpoint returning `[{id, name, health_status, last_check}]`
- [ ] Add `sources` IPC channel to `frontend/electron/preload.ts` and `frontend/electron/main.ts`
- [ ] Create `SourceHealthBadge` React component that fetches data on mount and renders health dots
- [ ] Integrate `SourceHealthBadge` into the `App.tsx` sidebar source items, replacing mock statuses
