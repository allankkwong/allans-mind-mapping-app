/// <reference types="@electron-forge/plugin-vite/forge-vite-env" />

import type { GetDataReturnType } from "@/types/getDataReturnType.ts";
import { SettingsObj } from "@/types/schema.ts";
import { type Graph } from "@/types/schema.ts";

declare module "*.css";

export interface IElectronAPI {
    getData: (graphId: string) => Promise<GetDataReturnType>;
    saveData: (
        graphId: string,
        newGraphName: string,
        newNodes: WorkItemNode[],
        newEdges: Edge[],
        newSettingsObj: SettingsObj,
    ) => Promise<boolean>;
    getAllGraphTitles: () => Promise<Graph[]>;
    onBeforeQuit: (listenerFunction: () => void) => () => void;
    quitApp: () => void;
}

declare global {
    interface Window {
        electronAPI: IElectronAPI;
    }
}
