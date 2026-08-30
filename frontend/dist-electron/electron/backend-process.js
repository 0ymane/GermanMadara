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
exports.resolvePythonExecutable = resolvePythonExecutable;
exports.spawnBackend = spawnBackend;
const child_process_1 = require("child_process");
const electron_1 = require("electron");
const path = __importStar(require("path"));
const types_1 = require("../src/types");
const STDERR_BUFFER_SIZE = 20;
function resolvePythonExecutable() {
    if (electron_1.app.isPackaged) {
        return path.join(process.resourcesPath, "backend", "ausbildung-automator");
    }
    // From frontend/electron/ (compiled usually into frontend/dist-electron), but we'll use __dirname relative
    // Actually, we can use absolute path from app.getAppPath() 
    // In dev, app.getAppPath() is frontend/
    const BACKEND_DIR = path.join(electron_1.app.getAppPath(), "..", "backend");
    return path.join(BACKEND_DIR, ".venv", "Scripts", "python.exe");
}
function spawnBackend(secret, dbPath, onCrash) {
    return new Promise((resolve) => {
        let stderrBuffer = [];
        let currentChild = null;
        const BACKEND_DIR = path.join(electron_1.app.getAppPath(), "..", "backend");
        const exe = resolvePythonExecutable();
        const kill = () => {
            if (currentChild) {
                currentChild.kill();
            }
        };
        const addStderr = (data) => {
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
        }, types_1.STARTUP_TIMEOUT_MS);
        const env = { ...process.env };
        env.AUSBILDUNG_SECRET = secret;
        env.AUSBILDUNG_DB_PATH = dbPath;
        try {
            currentChild = (0, child_process_1.spawn)(exe, ["-m", "ausbildung_automator"], {
                env,
                cwd: BACKEND_DIR,
            });
        }
        catch (e) {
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
            if (resolved)
                return;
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
                    }
                    catch (e) {
                        // Ignore parse errors on partial lines
                    }
                }
            }
        });
        currentChild.stderr?.on("data", addStderr);
        currentChild.on("exit", () => {
            const crashStatus = {
                kind: "crashed",
                stderrTail: stderrBuffer.join("\n").trim()
            };
            if (!resolved) {
                resolved = true;
                clearTimeout(timeout);
                resolve({ status: crashStatus, kill });
            }
            else if (onCrash) {
                onCrash(crashStatus);
            }
        });
    });
}
