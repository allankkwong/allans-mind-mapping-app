import { contextBridge, ipcRenderer } from "electron";
import { type Edge } from "@xyflow/react";
import type { WorkItemNode } from "@/types/workItemNode.ts";

contextBridge.exposeInMainWorld("electronAPI", {
    getData: () => ipcRenderer.invoke("getData"),
    saveData: (newNodes: WorkItemNode[], newEdges: Edge[]) => ipcRenderer.invoke("saveData", newNodes, newEdges),
});
