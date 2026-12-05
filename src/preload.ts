import { contextBridge, ipcRenderer } from "electron";
import type { AppLevelData } from "@/types/appLevelData.ts";
import type { GetDataReturnType } from "@/types/getDataReturnType.ts";
import type { SavedDataPayload } from "@/types/savedDataPayload";
import { type MatchingNodeData } from "@/types/schema.ts";

contextBridge.exposeInMainWorld("electronAPI", {
    getGraphData(graphId: string): Promise<GetDataReturnType> {
        return ipcRenderer.invoke("get-graph-data", graphId);
    },

    saveData(payload: SavedDataPayload): Promise<boolean> {
        return ipcRenderer.invoke("save-data", payload);
    },

    getAppLevelData(): Promise<AppLevelData> {
        return ipcRenderer.invoke("get-app-level-data");
    },

    globalSearch(keyword: string): Promise<MatchingNodeData[]> {
        return ipcRenderer.invoke("global-search", keyword);
    },

    onBeforeQuit(listenerFunction: () => void): () => void {
        // Listens to channel user-quit-app
        // When a new IPC message arrives from main process,
        // listenerFunction would be called with listenerFunction(event, args...)
        ipcRenderer.on("user-quit-app", listenerFunction);

        return () => ipcRenderer.off("user-quit-app", listenerFunction);
    },

    quitApp(): void {
        // Send an asynchronous message to the main process via channel app-quit-ready
        ipcRenderer.send("app-quit-ready");
    },

    platform: process.platform,
});
