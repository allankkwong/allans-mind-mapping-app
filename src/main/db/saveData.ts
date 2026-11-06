import { type IpcMainInvokeEvent, BrowserWindow } from "electron";
import { Edge } from "@xyflow/react";

import { compareOldVsNewState, type StateChange } from "../lastSavedState.ts";
import { SettingsObj } from "@/types/schema.ts";
import { WorkItemNode } from "@/types/workItemNode";
import { updateLastSavedState } from "@/main/lastSavedState.ts";
import {
    db,
    insertItemsStmt,
    updateItemsStmt,
    insertEdgesStmt,
    updateEdgesStmt,
    deleteEdgesStmt,
    deleteItemsStmt,
    upsertSettingsStmt,
} from "./db.ts";

/**
 * This function does the following:
 * 1. Receive the in-memory app state (nodes and edges) from renderer process through its function parameters
 * 2. Compare the changes the user made since the last save
 * 3. Save the changes to the database by an SQL transaction
 * 4. If the SQL tranasction was successful, update the in-memory state of LastSavedState for the next save
 * 5. Inform the user whether the save was succcessful or not by returning a boolean
 * @param newNodes nodes received from renderer process after user saved their progress
 * @param newEdges edges received from renderer process after user saved their progress
 * @param newSettingsObj user settings received from renderer process after user saved their progress
 * @returns true if the SQL transaction is successful, false otherwise
 */
export async function saveData(
    event: IpcMainInvokeEvent,
    newNodes: WorkItemNode[],
    newEdges: Edge[],
    newSettingsObj: SettingsObj,
): Promise<boolean> {
    // 1. TODO: validate data from renderer process

    // 2. compare old vs. new
    const changesSinceLastSave: StateChange = compareOldVsNewState(newNodes, newEdges, newSettingsObj);

    // 3. Perform INSERT/UPDATE/DELETE in a SQL transaction.
    // Create a transaction
    const transaction = db.transaction((changes: StateChange) => {
        for (const node of changes.addedNodes) {
            const dataObj = node.data;
            insertItemsStmt.run(node.id, dataObj.label, dataObj.notes, dataObj.currentStatus);
        }
        for (const node of changes.updatedNodes) {
            const dataObj = node.data;
            updateItemsStmt.run(dataObj.label, dataObj.notes, dataObj.currentStatus, node.id);
        }
        for (const edge of changes.addedEdges) {
            insertEdgesStmt.run(edge.id, edge.source, edge.target);
        }
        for (const edge of changes.updatedEdges) {
            updateEdgesStmt.run(edge.source, edge.target, edge.id);
        }
        for (const edgeId of changes.deletedEdgeIds) {
            deleteEdgesStmt.run(edgeId);
        }
        for (const nodeId of changes.deletedNodeIds) {
            deleteItemsStmt.run(nodeId);
        }

        for (const setting of changes.updatedSettings) {
            upsertSettingsStmt.run(setting.key, JSON.stringify(setting.value));
        }
    });

    // Execute the transaction
    try {
        transaction(changesSinceLastSave);

        console.log("Transaction performed successfully!");
        updateLastSavedState(newNodes, newEdges, newSettingsObj);
        // TODO: Change return value to return a promise which rejects when something failed

        return true;
    } catch (e) {
        console.error("ERROR: Transaction failed.\n", e);
        return false;
    }
}
