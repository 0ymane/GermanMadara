import { contextBridge, ipcRenderer } from "electron";
import { BackendStatus } from "../src/types";

export const backendAPI = {
  start: () => ipcRenderer.invoke("backend:start"),
  health: (port: number) => ipcRenderer.invoke("backend:health", port),
  status: () => ipcRenderer.invoke("backend:status"),
  onStatusChange: (cb: (status: BackendStatus) => void) =>
    ipcRenderer.on("backend:status-change", (_, status) => cb(status)),
};

contextBridge.exposeInMainWorld("backend", backendAPI);


