import { BackendStatus, STARTUP_TIMEOUT_MS, HEALTH_POLL_INTERVAL_MS, DEAD_POLL_THRESHOLD } from "../types";

export type ErrorBackendStatus = Exclude<BackendStatus, { kind: "ready" | "loading" }>;

export function ErrorScreen({ status, onRetry }: { status: ErrorBackendStatus; onRetry: () => void }) {
  let content = null;
  switch (status.kind) {
    case "spawn-error":
      content = <div>Backend binary not found or failed to spawn: {status.detail}</div>;
      break;
    case "timeout":
      content = <div>Backend failed to start within {STARTUP_TIMEOUT_MS / 1000}s.</div>;
      break;
    case "crashed":
      content = (
        <div>
          <p>Backend crashed:</p>
          <pre>{status.stderrTail}</pre>
        </div>
      );
      break;
    case "auth-mismatch":
      content = <div>Secret mismatch. Restart the app. Detail: {status.detail}</div>;
      break;
    case "backend-died":
      content = (
        <div>
          <p>Backend became unresponsive after {DEAD_POLL_THRESHOLD * HEALTH_POLL_INTERVAL_MS / 1000}s.</p>
          <pre>{status.recentStderr}</pre>
        </div>
      );
      break;
    default: {
      // Compile-time exhaustive check
      const _exhaustive: never = status;
      return _exhaustive;
    }
  }

  return (
    <div>
      <h1>Startup Error</h1>
      {content}
      <div style={{ marginTop: "20px" }}>
        <button onClick={onRetry}>Retry Connection</button>
      </div>
    </div>
  );
}
