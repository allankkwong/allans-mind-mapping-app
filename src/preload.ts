import { contextBridge, ipcRenderer } from "electron";
import { type Edge } from "@xyflow/react";
import type { WorkItemNode } from "@/types/workItemNode.ts";
import { SettingsObj } from "@/types/schema.ts";
import type { GetDataReturnType } from "@/types/getDataReturnType.ts";

contextBridge.exposeInMainWorld("electronAPI", {
    getData(): Promise<GetDataReturnType> {
        return ipcRenderer.invoke("getData");
    },

    saveData(newNodes: WorkItemNode[], newEdges: Edge[], newSettingsObj: SettingsObj): Promise<boolean> {
        return ipcRenderer.invoke("saveData", newNodes, newEdges, newSettingsObj);
    },

    onBeforeQuit(listenerFunction: () => void): () => void {
        ipcRenderer.on("user-quit-app", listenerFunction);

        return () => ipcRenderer.off("user-quit-app", listenerFunction);
    },

    quitApp(): void {
        ipcRenderer.send("app-quit-ready");
    },
});
