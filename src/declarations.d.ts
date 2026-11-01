/// <reference types="@electron-forge/plugin-vite/forge-vite-env" />

import type { GetDataReturnType } from "@/types/getDataReturnType.ts";

declare module "*.css";

export interface IElectronAPI {
    getData: () => Promise<GetDataReturnType>;
    saveData: (
        newNodes: WorkItemNode[],
        newEdges: Edge[],
        newIsApplyColor: boolean,
        newIsAutoLayout: boolean,
    ) => Promise<boolean>;
}

declare global {
    interface Window {
        electronAPI: IElectronAPI;
    }
}
