"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
const path = __importStar(require("path"));
const crypto = __importStar(require("crypto"));
const backend_process_1 = require("./backend-process");
// Suppress Chromium console spam (like the Autofill DevTools errors) in the terminal
electron_1.app.commandLine.appendSwitch("log-level", "3");
// Generate per-session secret — never written to disk
const secret = crypto.randomBytes(32).toString("hex");
let mainWindow = null;
let currentStatus = { kind: "loading" };
async function fetchHealth(port, secret) {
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
        return { ok: true, data: data };
    }
    catch (err) {
        return { ok: false, error: err.message };
    }
}
function createWindow() {
    mainWindow = new electron_1.BrowserWindow({
        width: 800,
        height: 600,
        webPreferences: {
            preload: path.join(__dirname, "preload.js"),
            contextIsolation: true,
            nodeIntegration: false,
        },
    });
    if (electron_1.app.isPackaged) {
        mainWindow.loadFile(path.join(__dirname, "../dist/index.html"));
    }
    else {
        // Vite dev server URL
        mainWindow.loadURL("http://127.0.0.1:5173");
        // If Vite hasn't started yet, retry loading
        mainWindow.webContents.on('did-fail-load', () => {
            setTimeout(() => {
                mainWindow?.loadURL("http://127.0.0.1:5173");
            }, 1000);
        });
        mainWindow.webContents.openDevTools();
    }
}
electron_1.app.whenReady().then(createWindow);
electron_1.app.on("window-all-closed", () => {
    if (process.platform !== "darwin") {
        electron_1.app.quit();
    }
});
// IPC handlers
electron_1.ipcMain.handle("backend:start", async () => {
    // Set dbPath to userData directory
    const dbPath = path.join(electron_1.app.getPath("userData"), "app.db");
    const { status, kill } = await (0, backend_process_1.spawnBackend)(secret, dbPath, (crashedStatus) => {
        currentStatus = crashedStatus;
        if (mainWindow && !mainWindow.isDestroyed()) {
            mainWindow.webContents.send("backend:status-change", crashedStatus);
        }
    });
    currentStatus = status;
    return status;
});
electron_1.ipcMain.handle("backend:health", async (_, port) => {
    return fetchHealth(port, secret);
});
electron_1.ipcMain.handle("backend:status", () => currentStatus);
