import { sqlStatements } from "../db.ts";
import { GraphSchema, type Graph, type SettingsObj, SettingsSchemaDB } from "@/types/schema.ts";
import { AppLevelData } from "@/types/appLevelData.ts";
import { updateLastSavedAppState } from "@/main/lastSavedState.ts";

export async function getAppLevelData(): Promise<AppLevelData> {
    const graphs = getAllGraphsFromDb();
    const settings = getSettingsFromDb();

    console.log("getAppLevelData():", getAppLevelData);
    console.log("graphs:", graphs);
    console.log("settings:", settings);

    updateLastSavedAppState(settings);

    return {
        graphs: graphs,
        settings: settings,
    };
}

function getAllGraphsFromDb(): Graph[] {
    return sqlStatements.selectAllGraphsStmt.all().map((graph) => GraphSchema.parse(graph));
}

function getSettingsFromDb(): SettingsObj {
    const settingsArr = sqlStatements.selectSettingsStmt.all().map((setting) => SettingsSchemaDB.parse(setting));

    const settingsObj: Partial<SettingsObj> = {};
    for (const setting of settingsArr) {
        settingsObj[setting.key as keyof SettingsObj] = JSON.parse(setting.value);
    }

    return settingsObj as SettingsObj;
}
