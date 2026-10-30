/// <reference types="@electron-forge/plugin-vite/forge-vite-env" />
declare module "*.css";

export interface IElectronAPI {
    getItemsEdges: () => Promise<ItemsEdges>;
    saveData: (newNodes: WorkItemNode[], newEdges: Edge[]) => Promise<boolean>;
}

declare global {
    interface Window {
        electronAPI: IElectronAPI;
    }
}
