import { type IpcMainInvokeEvent } from "electron";

import {
    lastSavedGraphsMap,
    compareOldVsNewGraphState,
    compareOldVsNewAppState,
    type StateChange,
} from "../../lastSavedState.ts";
import { updateLastSavedState } from "@/main/lastSavedState.ts";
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
 * @param _event event object
 * @param graphId id of the graph that was updated by the user
 * @param newNodes nodes received from renderer process after user saved their progress
 * @param newEdges edges received from renderer process after user saved their progress
 * @param newSettingsObj user settings received from renderer process after user saved their progress
 * @returns true if the SQL transaction is successful, false otherwise
 */
export async function saveData(_event: IpcMainInvokeEvent, payload: SavedDataPayload): Promise<boolean> {
    // TODO: validate data from renderer process
    for (const graph of payload.graphData) {
        // If the graph is newly created (does not exist in the previous save), add it to graphsMap
        const isNewGraph: boolean = !lastSavedGraphsMap.has(graph.graphId);

        // compare old vs. new
        const changesSinceLastSave: StateChange = compareOldVsNewGraphState(
            graph.graphId,
            graph.newGraphTitle,
            graph.newNodes,
            graph.newEdges,
        );

        // Perform INSERT/UPDATE/DELETE in a SQL transaction.
        // Create a transaction
        const transaction = db.transaction((changes: StateChange) => {
            if (isNewGraph) {
                executeSql("insertGraphsStmt", sqlStatements.insertGraphsStmt, graph.graphId, graph.newGraphTitle);
            }

            if (changes.updatedGraphName !== null) {
                executeSql("updateGraphsStmt", sqlStatements.updateGraphsStmt, changes.updatedGraphName, graph.graphId);
            }

            for (const node of changes.addedNodes) {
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
            for (const node of changes.updatedNodes) {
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
            for (const edge of changes.addedEdges) {
                executeSql(
                    "insertEdgesStmt",
                    sqlStatements.insertEdgesStmt,
                    edge.id,
                    edge.source,
                    edge.target,
                    graph.graphId,
                );
            }
            for (const edge of changes.updatedEdges) {
                executeSql(
                    "updateEdgesStmt",
                    sqlStatements.updateEdgesStmt,
                    edge.source,
                    edge.target,
                    graph.graphId,
                    edge.id,
                );
            }
            for (const edgeId of changes.deletedEdgeIds) {
                executeSql("deleteEdgesStmt", sqlStatements.deleteEdgesStmt, edgeId);
            }
            for (const nodeId of changes.deletedNodeIds) {
                executeSql("deleteItemsStmt", sqlStatements.deleteItemsStmt, nodeId);
            }
        });

        // Execute the transaction
        try {
            transaction(changesSinceLastSave);
            // TODO: Change return value to return a promise which rejects when something failed
        } catch (e) {
            console.error("ERROR: Transaction failed.\n", e);
            return false;
        }
    }

    // Handle settingsObj
    // compare old vs. new
    const updatedSettings: Setting[] = compareOldVsNewAppState(payload.newSettingsObj);
    try {
        for (const setting of updatedSettings) {
            sqlStatements.upsertSettingsStmt.run(setting.key, JSON.stringify(setting.value));
        }
        updateLastSavedState(payload);
    } catch (e) {
        console.error("ERROR: Updating settings to database failed.\n", e);
        return false;
    }
    return true;
}
