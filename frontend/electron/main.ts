import { app, BrowserWindow, ipcMain } from "electron";
import * as path from "path";
import * as crypto from "crypto";
import { spawnBackend } from "./backend-process";
import { BackendStatus, HealthReport, ResolvedBackendStatus, FetchHealthResult } from "../src/types";

// Suppress Chromium console spam (like the Autofill DevTools errors) in the terminal
app.commandLine.appendSwitch("log-level", "3");

// Generate per-session secret — never written to disk
const secret = crypto.randomBytes(32).toString("hex");

let mainWindow: BrowserWindow | null = null;
let currentStatus: BackendStatus = { kind: "loading" };

async function fetchHealth(port: number, secret: string): Promise<FetchHealthResult> {
  try {
    const res = await fetch(`http://127.0.0.1:${port}/health`, {
      headers: { Authorization: `Bearer ${secret}` },
      signal: AbortSignal.timeout(5000),
    });
    
    if (res.status === 401) {
      return { ok: false, error: "auth-mismatch" };
    }
    
    if (!res.ok) {
      return { ok: false, error: "http-error" };
    }
    
    const data = await res.json();
    return { ok: true, data: data as HealthReport };
  } catch (err: any) {
    return { ok: false, error: err.message };
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 800,
    height: 600,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (app.isPackaged) {
    mainWindow.loadFile(path.join(__dirname, "../dist/index.html"));
  } else {
    // Vite dev server URL
    mainWindow.loadURL("http://127.0.0.1:5173");
    
    // If Vite hasn't started yet, retry loading
    mainWindow.webContents.on('did-fail-load', () => {
      setTimeout(() => {
        mainWindow?.loadURL("http://127.0.0.1:5173");
      }, 1000);
    });
  }
}

app.whenReady().then(createWindow);

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

// IPC handlers
ipcMain.handle("backend:start", async () => {
  // Set dbPath to userData directory
  const dbPath = path.join(app.getPath("userData"), "app.db");
  const { status, kill } = await spawnBackend(secret, dbPath, (crashedStatus) => {
    currentStatus = crashedStatus;
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send("backend:status-change", crashedStatus);
    }
  });
  currentStatus = status;
  return status;
});

ipcMain.handle("backend:health", async (_, port: number) => {
  return fetchHealth(port, secret);
});

ipcMain.handle("backend:status", () => currentStatus);
