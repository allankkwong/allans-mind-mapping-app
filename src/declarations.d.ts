/// <reference types="@electron-forge/plugin-vite/forge-vite-env" />

import type { GetDataReturnType } from "@/types/getDataReturnType.ts";
import type { SettingsObj } from "@/types/settingsObj";

declare module "*.css";

export interface IElectronAPI {
    getData: () => Promise<GetDataReturnType>;
    saveData: (newNodes: WorkItemNode[], newEdges: Edge[], newSettingsObj: SettingsObj) => Promise<boolean>;
}

declare global {
    interface Window {
        electronAPI: IElectronAPI;
    }
}
