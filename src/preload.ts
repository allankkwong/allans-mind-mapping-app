import { contextBridge, ipcRenderer } from "electron";
import { type Edge } from "@xyflow/react";
import type { WorkItemNode } from "@/types/workItemNode.ts";
import { SettingsObj, type Graph } from "@/types/schema.ts";
import type { AppLevelData } from "@/types/appLevelData.ts";
import type { GetDataReturnType } from "@/types/getDataReturnType.ts";

contextBridge.exposeInMainWorld("electronAPI", {
    getGraphData(graphId: string): Promise<GetDataReturnType> {
        return ipcRenderer.invoke("get-graph-data", graphId);
    },

    saveData(
        graphId: string,
        newGraphName: string,
        newNodes: WorkItemNode[],
        newEdges: Edge[],
        newSettingsObj: SettingsObj,
    ): Promise<boolean> {
        return ipcRenderer.invoke("save-data", graphId, newGraphName, newNodes, newEdges, newSettingsObj);
    },

    getAppLevelData(): Promise<AppLevelData> {
        return ipcRenderer.invoke("get-app-level-data");
    },

    onBeforeQuit(listenerFunction: () => void): () => void {
        ipcRenderer.on("user-quit-app", listenerFunction);

        return () => ipcRenderer.off("user-quit-app", listenerFunction);
    },

    quitApp(): void {
        ipcRenderer.send("app-quit-ready");
    },
});
