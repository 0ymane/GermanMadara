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

declare global {
  interface Window {
    backend: {
      start: () => Promise<ResolvedBackendStatus>;
      health: (port: number) => Promise<FetchHealthResult>;
      status: () => Promise<BackendStatus>;
      onStatusChange: (cb: (status: BackendStatus) => void) => void;
    };
  }
}
