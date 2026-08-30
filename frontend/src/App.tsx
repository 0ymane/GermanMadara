import { useEffect, useState, useCallback, useRef } from "react";
import { BackendStatus, HealthReport, HEALTH_POLL_INTERVAL_MS, DEAD_POLL_THRESHOLD } from "./types";
import { HealthPanel } from "./components/HealthPanel";
import { ErrorScreen, ErrorBackendStatus } from "./components/ErrorScreen";


// We duplicate these constants so they can be available in the renderer easily
// Note: In real app, we might expose these constants via preload.

function App() {
  const [status, setStatus] = useState<BackendStatus>({ kind: "loading" });
  const [healthData, setHealthData] = useState<HealthReport | null>(null);
  const consecutiveFailures = useRef(0);

  const startBackend = useCallback(async () => {
    setStatus({ kind: "loading" });
    const newStatus = await window.backend.start();
    setStatus(newStatus);
  }, []);

  useEffect(() => {
    startBackend();
  }, [startBackend]);

  const pollingPort = status.kind === "ready" ? status.port : null;

  useEffect(() => {
    if (pollingPort === null) return;

    const interval = setInterval(async () => {
      const health = await window.backend.health(pollingPort);
      if (health.ok) {
        consecutiveFailures.current = 0;
        setHealthData(health.data);
      } else {
        consecutiveFailures.current += 1;
        if (consecutiveFailures.current >= DEAD_POLL_THRESHOLD) {
          setStatus({ 
            kind: "backend-died", 
            lastKnownPort: pollingPort, 
            recentStderr: "Backend became unresponsive after repeated health checks." 
          });
        }
      }
    }, HEALTH_POLL_INTERVAL_MS);

    // Initial fetch
    window.backend.health(pollingPort).then((health) => {
      if (health.ok) {
        setHealthData(health.data);
      } else if (health.error === "auth-mismatch") {
        setStatus({ kind: "auth-mismatch", detail: "Shared secret mismatch" });
      }
    });

    return () => clearInterval(interval);
  }, [pollingPort]);

  // Handle updates from main process (like unexpected exit before polling catches it)
  useEffect(() => {
    window.backend.onStatusChange((newStatus: BackendStatus) => {
      setStatus(newStatus);
    });
  }, []);

  return (
    <div className="container">
      {status.kind === "loading" && <div>Starting backend... Please wait.</div>}
      
      {status.kind === "ready" && healthData && (
        <HealthPanel report={healthData} />
      )}
      
      {status.kind !== "ready" && status.kind !== "loading" && (
        <ErrorScreen status={status as ErrorBackendStatus} onRetry={startBackend} />
      )}
    </div>
  );
}

export default App;
