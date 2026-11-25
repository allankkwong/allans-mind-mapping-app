/// <reference types="@electron-forge/plugin-vite/forge-vite-env" />

import type { GetDataReturnType } from "@/types/getDataReturnType.ts";
import type { AppLevelData } from "@/types/appLevelData.ts";
import type { SavedDataPayload } from "@/types/savedDataPayload";
import { type MatchingNodeData } from "@/types/schema.ts";

declare module "*.css";

export interface IElectronAPI {
    getGraphData: (graphId: string) => Promise<GetDataReturnType>;
    saveData: (payload: SavedDataPayload) => Promise<boolean>;
    getAppLevelData: () => Promise<AppLevelData>;
    globalSearch: (keyword: string) => Promise<MatchingNodeData[]>;
    onBeforeQuit: (listenerFunction: () => void) => () => void;
    quitApp: () => void;
}

declare global {
    interface Window {
        electronAPI: IElectronAPI;
    }
}
