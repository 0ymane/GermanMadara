export type HealthReport = {
  db_connected: boolean;
  wal_mode: boolean;
  migration_version: string | null;
};

export type BackendStatus =
  | { kind: "loading" }
  | { kind: "ready"; port: number }
  | { kind: "spawn-error"; detail: string }
  | { kind: "timeout" }
  | { kind: "crashed"; stderrTail: string }
  | { kind: "auth-mismatch"; detail: string }
  | { kind: "backend-died"; lastKnownPort: number; recentStderr: string };

// We export a subset that is explicitly resolved by the backend process 
// the "loading" state is more of a frontend/lifecycle state, 
// but we'll include it in BackendStatus for frontend React components.
export type ResolvedBackendStatus = Exclude<BackendStatus, { kind: "loading" }>;

export const STARTUP_TIMEOUT_MS = 10_000;
export const HEALTH_POLL_INTERVAL_MS = 30_000;
export const DEAD_POLL_THRESHOLD = 3;

export type FetchHealthResult = { ok: true; data: HealthReport } | { ok: false; error: string };

export interface Source {
  id: string;
  name: string;
  health_status: "ok" | "timeout" | "error";
  last_check: string | null;
}

export interface ScrapeQuery {
  job_title: string;
  city: string;
  radius_km?: number;
}

export interface ScrapeJobStatus {
  status: "pending" | "running" | "completed" | "failed" | "interrupted";
  items_found: number | null;
  error_message: string | null;
}

export interface Opportunity {
  id: string;
  title: string;
  company: string;
  city: string;
  salary_formatted: string;
  salary_amount: number;
  posted_date: string | null;
  start_date: string | null;
  match_score: number;
  source: string;
  source_label: string;
  tags: string[];
  isFavorite?: boolean;
  description: string;
  requirements: string[];
  source_url: string;
}

declare global {
  interface Window {
    backend: {
      start: () => Promise<ResolvedBackendStatus>;
      health: (port: number) => Promise<FetchHealthResult>;
      status: () => Promise<BackendStatus>;
      onStatusChange: (cb: (status: BackendStatus) => void) => void;
      sources: (port: number) => Promise<Source[]>;
      opportunities: (port: number) => Promise<Opportunity[]>;
      scrapeTrigger: (port: number, query: ScrapeQuery) => Promise<{ scrape_job_id: string }>;
      scrapeStatus: (port: number, jobId: string) => Promise<ScrapeJobStatus>;
    };
  }
}
