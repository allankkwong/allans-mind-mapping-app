import { contextBridge, ipcRenderer } from "electron";
import { type Edge } from "@xyflow/react";
import type { WorkItemNode } from "@/types/workItemNode.ts";
import { SettingsObj, type Graph } from "@/types/schema.ts";
import type { GetDataReturnType } from "@/types/getDataReturnType.ts";

contextBridge.exposeInMainWorld("electronAPI", {
    getData(graphId: string): Promise<GetDataReturnType> {
        return ipcRenderer.invoke("getData", graphId);
    },

    saveData(
        graphId: string,
        newGraphName: string,
        newNodes: WorkItemNode[],
        newEdges: Edge[],
        newSettingsObj: SettingsObj,
    ): Promise<boolean> {
        return ipcRenderer.invoke("saveData", graphId, newGraphName, newNodes, newEdges, newSettingsObj);
    },

    getAllGraphTitles(): Promise<Graph[]> {
        return ipcRenderer.invoke("getAllGraphTitles");
    },

    onBeforeQuit(listenerFunction: () => void): () => void {
        ipcRenderer.on("user-quit-app", listenerFunction);

        return () => ipcRenderer.off("user-quit-app", listenerFunction);
    },

    quitApp(): void {
        ipcRenderer.send("app-quit-ready");
    },
});
