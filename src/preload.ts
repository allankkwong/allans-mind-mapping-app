import { contextBridge, ipcRenderer } from "electron";
import { type Edge } from "@xyflow/react";
import type { WorkItemNode } from "@/types/workItemNode.ts";
import type { SettingsObj } from "@/types/settingsObj";

contextBridge.exposeInMainWorld("electronAPI", {
    getData: () => ipcRenderer.invoke("getData"),
    saveData: (newNodes: WorkItemNode[], newEdges: Edge[], newSettingsObj: SettingsObj) =>
        ipcRenderer.invoke("saveData", newNodes, newEdges, newSettingsObj),
});
