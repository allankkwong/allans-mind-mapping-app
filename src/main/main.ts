import { installExtension, REACT_DEVELOPER_TOOLS } from "electron-devtools-installer";
import { app, BrowserWindow, ipcMain, net, protocol, type IpcMainInvokeEvent, type WebFrameMain } from "electron";
import path from "node:path";
import { pathToFileURL } from "node:url";
import started from "electron-squirrel-startup";
import fs from "node:fs";

import { getGraphData } from "@/main/db/database-operations/getGraphData.ts";
import { saveData } from "@/main/db/database-operations/saveData.ts";
import { getAppLevelData } from "@/main/db/database-operations/getAppLevelData.ts";
import { globalSearch } from "@/main/db/database-operations/globalSearch.ts";
import { keywordSchema, SavedDataPayloadSchema, uuidSchema as UUIDSchema } from "@/types/schema";
import type { SavedDataPayload } from "@/types/savedDataPayload.ts";
import { db } from "@/main/db/db.ts";

const APP_SCHEME = "app";
const APP_HOST = "planning-app";
const APP_ORIGIN = `${APP_SCHEME}://${APP_HOST}`;
const DEV_SERVER_ORIGIN = MAIN_WINDOW_VITE_DEV_SERVER_URL ? new URL(MAIN_WINDOW_VITE_DEV_SERVER_URL).origin : null;

protocol.registerSchemesAsPrivileged([
    {
        scheme: APP_SCHEME,
        privileges: {
            standard: true,
            secure: true,
            supportFetchAPI: true,
            corsEnabled: true,
        },
    },
]);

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

    mainWindow.removeMenu();

    // and load the index.html of the app.
    if (DEV_SERVER_ORIGIN) {
        mainWindow.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
    } else {
        mainWindow.loadURL(`${APP_ORIGIN}/index.html`);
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
    if (!DEV_SERVER_ORIGIN) {
        const rendererDirectory = path.resolve(__dirname, "../renderer", MAIN_WINDOW_VITE_NAME);

        protocol.handle(APP_SCHEME, (request) => {
            let requestUrl: URL;
            let requestedPath: string;

            try {
                requestUrl = new URL(request.url);
                requestedPath = decodeURIComponent(requestUrl.pathname);
            } catch {
                return new Response("Bad request", { status: 400 });
            }

            if (requestUrl.origin !== APP_ORIGIN || request.method !== "GET") {
                return new Response("Not found", { status: 404 });
            }

            if (requestedPath === "/") {
                requestedPath = "/index.html";
            }

            const filePath = path.resolve(rendererDirectory, `.${requestedPath}`);
            const relativePath = path.relative(rendererDirectory, filePath);
            if (relativePath === ".." || relativePath.startsWith(`..${path.sep}`) || path.isAbsolute(relativePath)) {
                return new Response("Not found", { status: 404 });
            }

            return net.fetch(pathToFileURL(filePath).toString());
        });
    }

    // Install React Dev Tools
    installExtension(REACT_DEVELOPER_TOOLS)
        // .then((react) => console.log(`Added Extensions:  ${react.name}`))
        .catch((err) => console.error("An error occurred: ", err));

    ipcMain.handle("get-graph-data", async (e: IpcMainInvokeEvent, graphId: string) => {
        if (!validateSender(e.senderFrame)) {
            throw new Error("Untrusted sender");
        }
        UUIDSchema.parse(graphId);
        return getGraphData(graphId);
        // const result = UUIDSchema.safeParse(graphId);
        // if (!result.success) {
        //     return {
        //         success: false,
        //         error: {
        //             code: IPCErrorCode.VALIDATION_ERROR,
        //             message: result.error,
        //         },
        //     };
        // } else {
        //     return {
        //         success: true,
        //         data: getGraphData(result.data),
        //     };
        // }
    });

    ipcMain.handle("save-data", async (e: IpcMainInvokeEvent, payload: SavedDataPayload) => {
        if (!validateSender(e.senderFrame)) {
            throw new Error("Untrusted sender");
        }

        // const result = SavedDataPayloadSchema.safeParse(payload);

        // if (!result.success) {
        //     return {
        //         success: false,
        //         error: {
        //             code: IPCErrorCode.VALIDATION_ERROR,
        //             message: result.error,
        //         },
        //     };
        // } else {
        //     return {
        //         success: true,
        //         data: getGraphData(result.data),
        //     };
        // }
        SavedDataPayloadSchema.parse(payload);
        return saveData(payload);
    });

    ipcMain.handle("get-app-level-data", async (e: IpcMainInvokeEvent) => {
        if (!validateSender(e.senderFrame)) {
            throw new Error("Untrusted sender");
        }
        return getAppLevelData();
    });

    ipcMain.handle("global-search", async (e: IpcMainInvokeEvent, keyword: string) => {
        if (!validateSender(e.senderFrame)) {
            throw new Error("Untrusted sender");
        }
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
ipcMain.on("app-quit-ready", (event) => {
    if (!validateSender(event.senderFrame)) {
        throw new Error("Untrusted sender");
    }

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

function validateSender(frame: WebFrameMain | null) {
    const expectedOrigin = DEV_SERVER_ORIGIN ?? APP_ORIGIN;
    return Boolean(
        frame && mainWindow && frame === mainWindow.webContents.mainFrame && frame.origin === expectedOrigin,
    );
}
