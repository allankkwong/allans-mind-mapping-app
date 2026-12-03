import { installExtension, REACT_DEVELOPER_TOOLS } from "electron-devtools-installer";
import { app, BrowserWindow, ipcMain, type IpcMainInvokeEvent } from "electron";
import path from "node:path";
import started from "electron-squirrel-startup";
import fs from "node:fs";

import { getGraphData } from "@/main/db/database-operations/getGraphData";
import { saveData } from "@/main/db/database-operations/saveData.ts";
import { getAppLevelData } from "./db/database-operations/getAppLevelData";
import { globalSearch } from "./db/database-operations/globalSearch";
import { keywordSchema, uuidSchema } from "@/types/schema";
import type { SavedDataPayload } from "@/types/savedDataPayload.ts";
import { db } from "@/main/db/db.ts";

const logPath = path.join(app.getPath("userData"), "lifecycle.log");

function logEvent(event: string) {
    fs.appendFileSync(logPath, `${new Date().toISOString()} - ${event}\n`);
}

// Handle creating/removing shortcuts on Windows when installing/uninstalling.
if (started) {
    app.quit();
}

let mainWindow: BrowserWindow;
let isQuitting = false;
let isCtrlQ = false;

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
    if (!app.isPackaged) {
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
        .catch((err) => console.error("An error occurred: ", err));

    ipcMain.handle("get-graph-data", async (_event: IpcMainInvokeEvent, graphId: string) => {
        const parsedGraphId = uuidSchema.parse(graphId);
        return getGraphData(parsedGraphId);
    });

    ipcMain.handle("save-data", async (_event: IpcMainInvokeEvent, payload: SavedDataPayload) => {
        // TODO: validate data from renderer process

        // uuidSchema.parse(graphId);
        return saveData(payload);
    });

    ipcMain.handle("get-app-level-data", async () => {
        return getAppLevelData();
    });

    ipcMain.handle("global-search", async (_event: IpcMainInvokeEvent, keyword: string) => {
        const parsedKeyword = keywordSchema.parse(keyword);
        return globalSearch(parsedKeyword);
    });

    createWindow();

    mainWindow.on("close", (e) => {
        // logEvent("close");
        if (!isQuitting) {
            e.preventDefault(); // cancel the default behaviour: closing the window

            // send an IPC message from the main process to the target renderer
            mainWindow.webContents.send("user-quit-app");
        }
    });

    // mainWindow.on("closed", () => {
    //     logEvent("closed");
    // });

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
    // logEvent("window-all-closed");

    if (process.platform !== "darwin") {
        db.close();
        app.quit();
    }
});

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and import them here.

/**
 * Emitted when renderer process sends a message to main process to indicate that it is OK to quit the app
 */
ipcMain.on("app-quit-ready", () => {
    isQuitting = true;
    if (isCtrlQ) {
        // if user quit app by pressing Ctrl/Cmd + Q, we call app.quit()
        db.close();
        app.quit();
    } else {
        // if user quit app by pressing x button, we call mainWindow.close() instead
        // such that the window-all-closed event will be emitted after closing the window
        // (since our application only has one single window)
        // This allows us to follow the macOS convention of keeping the app alive until
        // the user quits explicitly with Cmd + Q.
        mainWindow.close();
    }
});

app.on("before-quit", () => {
    // logEvent("before-quit");
    if (!isQuitting) {
        isCtrlQ = true;
    }
});

// app.on("will-quit", () => {
//     logEvent("will-quit");
// });

// app.on("quit", () => {
//     logEvent("quit");
// });
