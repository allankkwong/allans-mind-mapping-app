import {
    lastSavedGraphsMap,
    compareOldVsNewGraphState,
    compareOldVsNewAppState,
    type StateChange,
    updateLastSavedAppState,
} from "../../lastSavedState.ts";
import { updateLastSavedGraphState } from "@/main/lastSavedState.ts";
import { db, sqlStatements } from "../db.ts";
import type { SavedDataPayload } from "@/types/savedDataPayload.ts";
import { Setting } from "@/types/schema.ts";
import { executeSql } from "./executeSql.ts";

/**
 * This function does the following:
 * 1. Receive the in-memory app state (nodes and edges) from renderer process through its function parameters
 * 2. Compare the changes the user made since the last save
 * 3. Save the changes to the database by an SQL transaction
 * 4. If the SQL tranasction was successful, update the in-memory state of LastSavedState for the next save
 * 5. Inform the user whether the save was succcessful or not by returning a boolean
 * @param payload payload object received from renderer process
 * @returns true if the SQL transaction is successful, false otherwise
 */
export function saveData(payload: SavedDataPayload): boolean {
    const { savedGraphData, newSettingsObj } = payload;

    for (const graph of savedGraphData) {
        const isNewGraph: boolean = !lastSavedGraphsMap.has(graph.graphId);

        // compare old vs. new
        const changesSinceLastSave: StateChange = compareOldVsNewGraphState(graph);

        // Perform INSERT/UPDATE/DELETE in a SQL transaction
        try {
            // transaction(changesSinceLastSave);
            db.exec("BEGIN TRANSACTION");

            if (isNewGraph) {
                executeSql("insertGraphsStmt", sqlStatements.insertGraphsStmt, graph.graphId, graph.newGraphTitle);
            }

            if (changesSinceLastSave.updatedGraphName !== null) {
                executeSql(
                    "updateGraphsStmt",
                    sqlStatements.updateGraphsStmt,
                    changesSinceLastSave.updatedGraphName,
                    graph.graphId,
                );
            }

            for (const node of changesSinceLastSave.addedNodes) {
                const dataObj = node.data;
                executeSql(
                    "insertItemsStmt",
                    sqlStatements.insertItemsStmt,
                    node.id,
                    dataObj.label,
                    dataObj.notes,
                    dataObj.currentStatus,
                    graph.graphId,
                );
            }

            for (const node of changesSinceLastSave.updatedNodes) {
                const dataObj = node.data;
                executeSql(
                    "updateItemsStmt",
                    sqlStatements.updateItemsStmt,
                    dataObj.label,
                    dataObj.notes,
                    dataObj.currentStatus,
                    graph.graphId,
                    node.id,
                );
            }

            for (const edge of changesSinceLastSave.addedEdges) {
                executeSql(
                    "insertEdgesStmt",
                    sqlStatements.insertEdgesStmt,
                    edge.id,
                    edge.source,
                    edge.target,
                    graph.graphId,
                );
            }

            for (const edge of changesSinceLastSave.updatedEdges) {
                executeSql(
                    "updateEdgesStmt",
                    sqlStatements.updateEdgesStmt,
                    edge.source,
                    edge.target,
                    graph.graphId,
                    edge.id,
                );
            }

            for (const edgeId of changesSinceLastSave.deletedEdgeIds) {
                executeSql("deleteEdgesStmt", sqlStatements.deleteEdgesStmt, edgeId);
            }

            for (const nodeId of changesSinceLastSave.deletedNodeIds) {
                executeSql("deleteItemsStmt", sqlStatements.deleteItemsStmt, nodeId);
            }

            for (const graphId of changesSinceLastSave.deletedGraphIds) {
                executeSql("deleteGraphsStmt", sqlStatements.deleteGraphsStmt, graphId);
            }

            db.exec("COMMIT");

            // TODO: Change return value to return a promise which rejects when something failed
        } catch (e) {
            db.exec("ROLLBACK");
            console.error("ERROR: Transaction failed.\n", e);
            return false;
        }
    }

    // Handle settingsObj
    // compare old vs. new
    const updatedSettings: Setting[] = compareOldVsNewAppState(newSettingsObj);
    try {
        for (const setting of updatedSettings) {
            sqlStatements.upsertSettingsStmt.run(setting.key, JSON.stringify(setting.value));
        }
        updateLastSavedGraphState(savedGraphData);
        updateLastSavedAppState(newSettingsObj);
    } catch (e) {
        console.error("ERROR: Updating settings to database failed.\n", e);
        return false;
    }
    return true;
}
