import { contextBridge, ipcRenderer } from "electron";
import type { AppLevelData } from "@/types/appLevelData.ts";
import type { GetDataReturnType } from "@/types/getDataReturnType.ts";
import type { SavedDataPayload } from "@/types/savedDataPayload";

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

    onBeforeQuit(listenerFunction: () => void): () => void {
        ipcRenderer.on("user-quit-app", listenerFunction);

        return () => ipcRenderer.off("user-quit-app", listenerFunction);
    },

    quitApp(): void {
        ipcRenderer.send("app-quit-ready");
    },
});
