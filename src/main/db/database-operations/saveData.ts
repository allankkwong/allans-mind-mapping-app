import { type IpcMainInvokeEvent } from "electron";
import { Edge } from "@xyflow/react";

import { lastSavedGraphsMap, compareOldVsNewState, type StateChange } from "../../lastSavedState.ts";
import { SettingsObj } from "@/types/schema.ts";
import { WorkItemNode } from "@/types/workItemNode";
import { updateLastSavedState, type GraphContent } from "@/main/lastSavedState.ts";
import { db, sqlStatements } from "../db.ts";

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
export async function saveData(
    _event: IpcMainInvokeEvent,
    graphId: string,
    newGraphName: string,
    newNodes: WorkItemNode[],
    newEdges: Edge[],
    newSettingsObj: SettingsObj,
): Promise<boolean> {
    // TODO: validate data from renderer process

    // If the graph is newly created (does not exist in the previous save), add it to graphsMap
    let isNewGraph: boolean = !lastSavedGraphsMap.has(graphId);
    if (isNewGraph) {
        const newGraphObj = {
            graphName: "",
            nodesMap: new Map<string, WorkItemNode>(),
            edgesMap: new Map<string, Edge>(),
            settingsObj: newSettingsObj,
        };
        lastSavedGraphsMap.set(graphId, newGraphObj);
    }

    // compare old vs. new
    const changesSinceLastSave: StateChange = compareOldVsNewState(
        graphId,
        newGraphName,
        newNodes,
        newEdges,
        newSettingsObj,
    );

    // Perform INSERT/UPDATE/DELETE in a SQL transaction.
    // Create a transaction
    const transaction = db.transaction((changes: StateChange) => {
        if (isNewGraph) {
            sqlStatements.insertGraphsStmt.run(graphId, newGraphName);
        }

        if (changes.updatedGraphName !== null) {
            sqlStatements.updateGraphsStmt.run(changes.updatedGraphName, graphId);
        }

        for (const node of changes.addedNodes) {
            const dataObj = node.data;
            sqlStatements.insertItemsStmt.run(node.id, dataObj.label, dataObj.notes, dataObj.currentStatus, graphId);
        }
        for (const node of changes.updatedNodes) {
            const dataObj = node.data;
            sqlStatements.updateItemsStmt.run(dataObj.label, dataObj.notes, dataObj.currentStatus, graphId, node.id);
        }
        for (const edge of changes.addedEdges) {
            sqlStatements.insertEdgesStmt.run(edge.id, edge.source, edge.target, graphId);
        }
        for (const edge of changes.updatedEdges) {
            sqlStatements.updateEdgesStmt.run(edge.source, edge.target, graphId, edge.id);
        }
        for (const edgeId of changes.deletedEdgeIds) {
            sqlStatements.deleteEdgesStmt.run(edgeId);
        }
        for (const nodeId of changes.deletedNodeIds) {
            sqlStatements.deleteItemsStmt.run(nodeId);
        }
        for (const setting of changes.updatedSettings) {
            sqlStatements.upsertSettingsStmt.run(setting.key, JSON.stringify(setting.value));
        }
    });

    // Execute the transaction
    try {
        transaction(changesSinceLastSave);

        console.log("Transaction performed successfully!");
        updateLastSavedState(graphId, newGraphName, newNodes, newEdges, newSettingsObj);
        // TODO: Change return value to return a promise which rejects when something failed

        return true;
    } catch (e) {
        console.error("ERROR: Transaction failed.\n", e);
        return false;
    }
}
