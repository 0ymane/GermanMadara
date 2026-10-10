import { contextBridge, ipcRenderer } from "electron";
import { BackendStatus } from "../src/types";

export const backendAPI = {
  start: () => ipcRenderer.invoke("backend:start"),
  health: (port: number) => ipcRenderer.invoke("backend:health", port),
  status: () => ipcRenderer.invoke("backend:status"),
  onStatusChange: (cb: (status: BackendStatus) => void) =>
    ipcRenderer.on("backend:status-change", (_, status) => cb(status)),
  sources: (port: number) => ipcRenderer.invoke("backend:sources", port),
  opportunities: (port: number) => ipcRenderer.invoke("backend:opportunities", port),
  scrapeTrigger: (port: number, query: any) => ipcRenderer.invoke("backend:scrape:trigger", port, query),
  scrapeStatus: (port: number, jobId: string) => ipcRenderer.invoke("backend:scrape:status", port, jobId),
};

contextBridge.exposeInMainWorld("backend", backendAPI);


