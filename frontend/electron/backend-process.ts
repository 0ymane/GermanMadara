import { spawn, ChildProcess } from "child_process";
import { app } from "electron";
import * as path from "path";
import { ResolvedBackendStatus, STARTUP_TIMEOUT_MS } from "../src/types";

const STDERR_BUFFER_SIZE = 20;
export type SpawnBackendResult = {
  status: ResolvedBackendStatus;
  kill: () => void;
};

export function resolvePythonExecutable(): string {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, "backend", "ausbildung-automator");
  }
  // From frontend/electron/ (compiled usually into frontend/dist-electron), but we'll use __dirname relative
  // Actually, we can use absolute path from app.getAppPath() 
  // In dev, app.getAppPath() is frontend/
  const BACKEND_DIR = path.join(app.getAppPath(), "..", "backend");
  return path.join(BACKEND_DIR, ".venv", "Scripts", "python.exe");
}

export function spawnBackend(
  secret: string, 
  dbPath: string, 
  onCrash?: (status: ResolvedBackendStatus) => void
): Promise<SpawnBackendResult> {
  return new Promise((resolve) => {
    let stderrBuffer: string[] = [];
    let currentChild: ChildProcess | null = null;
    const BACKEND_DIR = path.join(app.getAppPath(), "..", "backend");
    const exe = resolvePythonExecutable();
    
    const kill = () => {
      if (currentChild) {
        currentChild.kill();
      }
    };

    const addStderr = (data: Buffer | string) => {
      const lines = data.toString().split("\n");
      stderrBuffer.push(...lines);
      if (stderrBuffer.length > STDERR_BUFFER_SIZE) {
        stderrBuffer = stderrBuffer.slice(stderrBuffer.length - STDERR_BUFFER_SIZE);
      }
    };

    let resolved = false;

    // Timeout: Starts after cold-start + Alembic migration + antivirus I/O
    const timeout = setTimeout(() => {
      if (!resolved) {
        resolved = true;
        currentChild?.kill();
        resolve({ status: { kind: "timeout" }, kill });
      }
    }, STARTUP_TIMEOUT_MS);

    const env = { ...process.env };
    env.AUSBILDUNG_SECRET = secret;
    env.AUSBILDUNG_DB_PATH = dbPath;

    try {
      currentChild = spawn(exe, ["-m", "ausbildung_automator"], {
        env,
        cwd: BACKEND_DIR,
      });
    } catch (e: any) {
      if (!resolved) {
        resolved = true;
        clearTimeout(timeout);
        resolve({ status: { kind: "spawn-error", detail: e.message }, kill });
      }
      return;
    }

    currentChild.on("error", (err) => {
      if (!resolved) {
        resolved = true;
        clearTimeout(timeout);
        resolve({ status: { kind: "spawn-error", detail: err.message }, kill });
      }
    });

    currentChild.stdout?.on("data", (data) => {
      if (resolved) return;
      const text = data.toString();
      
      // Look for the JSON payload at the start of stdout.
      // We parse line by line to find the ready line.
      const lines = text.split("\n");
      for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed.startsWith("{")) {
          try {
            const parsed = JSON.parse(trimmed);
            if (parsed.status === "ready" && typeof parsed.port === "number") {
              resolved = true;
              clearTimeout(timeout);
              resolve({ status: { kind: "ready", port: parsed.port }, kill });
              return;
            }
          } catch (e) {
            // Ignore parse errors on partial lines
          }
        }
      }
    });

    currentChild.stderr?.on("data", addStderr);

    currentChild.on("exit", () => {
      const crashStatus: ResolvedBackendStatus = { 
        kind: "crashed", 
        stderrTail: stderrBuffer.join("\n").trim() 
      };
      
      if (!resolved) {
        resolved = true;
        clearTimeout(timeout);
        resolve({ status: crashStatus, kill });
      } else if (onCrash) {
        onCrash(crashStatus);
      }
    });
  });
}
