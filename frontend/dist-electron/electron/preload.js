"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.backendAPI = void 0;
const electron_1 = require("electron");
exports.backendAPI = {
    start: () => electron_1.ipcRenderer.invoke("backend:start"),
    health: (port) => electron_1.ipcRenderer.invoke("backend:health", port),
    status: () => electron_1.ipcRenderer.invoke("backend:status"),
    onStatusChange: (cb) => electron_1.ipcRenderer.on("backend:status-change", (_, status) => cb(status)),
};
electron_1.contextBridge.exposeInMainWorld("backend", exports.backendAPI);
