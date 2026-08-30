import { HealthReport } from "../types";

export function HealthPanel({ report }: { report: HealthReport }) {
  return (
    <div>
      <h1>System Health</h1>
      <div className="status-grid">
        <div className="status-card">
          <div className="status-label">Database Connection</div>
          <div className={`status-value ${report.db_connected ? 'success' : ''}`}>
            {report.db_connected ? "Connected" : "Disconnected"}
          </div>
        </div>
        <div className="status-card">
          <div className="status-label">WAL Mode</div>
          <div className={`status-value ${report.wal_mode ? 'success' : ''}`}>
            {report.wal_mode ? "Active" : "Inactive"}
          </div>
        </div>
        <div className="status-card">
          <div className="status-label">Migration Version</div>
          <div className="status-value">
            {report.migration_version || "None"}
          </div>
        </div>
      </div>
    </div>
  );
}
