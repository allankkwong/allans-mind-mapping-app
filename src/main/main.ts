import { installExtension, REACT_DEVELOPER_TOOLS } from "electron-devtools-installer";
import { app, BrowserWindow, ipcMain, type IpcMainInvokeEvent } from "electron";
import path from "node:path";
import started from "electron-squirrel-startup";

import { getGraphData } from "@/main/db/database-operations/getGraphData";
import { saveData } from "@/main/db/database-operations/saveData.ts";
import { getAppLevelData } from "./db/database-operations/getAppLevelData";
import { globalSearch } from "./db/database-operations/globalSearch";
import { keywordSchema, uuidSchema } from "@/types/schema";
import type { SavedDataPayload } from "@/types/savedDataPayload.ts";

// Handle creating/removing shortcuts on Windows when installing/uninstalling.
if (started) {
    app.quit();
}

let mainWindow: BrowserWindow;
let isQuitting: boolean = false;

function createWindow() {
    // Create the browser window.
    mainWindow = new BrowserWindow({
        width: 800,
        height: 600,
        webPreferences: {
            // attach preload script
            preload: path.join(__dirname, "preload.cjs"),
        },
    });

    // and load the index.html of the app.
    if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
        mainWindow.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
    } else {
        mainWindow.loadFile(path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`));
    }

    // Open the DevTools if in dev mode
    if (process.env.NODE_ENV !== "production") {
        mainWindow.webContents.openDevTools();
    }
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
    // Install React Dev Tools
    installExtension(REACT_DEVELOPER_TOOLS)
        // .then((react) => console.log(`Added Extensions:  ${react.name}`))
        .catch((err) => console.log("An error occurred: ", err));

    ipcMain.handle("get-graph-data", async (_event: IpcMainInvokeEvent, graphId: string) => {
        const parsedGraphId = uuidSchema.parse(graphId);
        return getGraphData(parsedGraphId);
    });

    ipcMain.handle("save-data", async (_event: IpcMainInvokeEvent, payload: SavedDataPayload) => {
        // TODO: validate data from renderer process

        // uuidSchema.parse(graphId);
        return saveData(payload);
    });

    ipcMain.handle("get-app-level-data", async (_event: IpcMainInvokeEvent) => {
        return getAppLevelData();
    });

    ipcMain.handle("global-search", async (_event: IpcMainInvokeEvent, keyword: string) => {
        const parsedKeyword = keywordSchema.parse(keyword);
        return globalSearch(parsedKeyword);
    });

    createWindow();

    mainWindow.on("close", (e) => {
        if (!isQuitting) {
            e.preventDefault();

            // ask user whether he wants to update unsaved changes by displaying an alert dialog
            mainWindow.webContents.send("user-quit-app");
        }
    });

    // On OS X it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    app.on("activate", () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on("window-all-closed", () => {
    if (process.platform !== "darwin") {
        app.quit();
    }
});

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and import them here.

ipcMain.on("app-quit-ready", () => {
    isQuitting = true;
    app.quit();
});
