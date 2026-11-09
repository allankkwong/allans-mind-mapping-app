/// <reference types="@electron-forge/plugin-vite/forge-vite-env" />

import type { GetDataReturnType } from "@/types/getDataReturnType.ts";
import { SettingsObj } from "@/types/schema.ts";
import type { AppLevelData } from "@/types/appLevelData.ts";

declare module "*.css";

export interface IElectronAPI {
    getGraphData: (graphId: string) => Promise<GetDataReturnType>;
    saveData: (
        graphId: string,
        newGraphName: string,
        newNodes: WorkItemNode[],
        newEdges: Edge[],
        newSettingsObj: SettingsObj,
    ) => Promise<boolean>;
    getAppLevelData: () => Promise<AppLevelData>;
    onBeforeQuit: (listenerFunction: () => void) => () => void;
    quitApp: () => void;
}

declare global {
    interface Window {
        electronAPI: IElectronAPI;
    }
}
