import { type IpcMainInvokeEvent } from "electron";
import type { GetDataReturnType } from "@/types/getDataReturnType.ts";
import { WorkItemNode, createWorkItemNode, createNewDataObj } from "@/types/workItemNode";
import { db, sqlStatements } from "../db.ts";
import {
    GraphSchemaDB,
    type GraphDB,
    WorkItemSchemaDB,
    type WorkItemDB,
    ParentChildRelationshipSchemaDB,
    type ParentChildRelationshipDB,
    type SettingsObj,
    SettingsSchemaDB,
} from "@/types/schema.ts";
import { Edge } from "@xyflow/react";
import { createWorkItemEdge } from "@/types/workItemEdge.ts";
import { lastSavedGraphsMap, updateLastSavedState } from "@/main/lastSavedState.ts";

/**
 * This function does the following:
 * 1. Read app data from the database
 * 2. Check whether the data received from database satisfies the schema defined in Zod
 * 3. Convert the format of the data to match the data format required by the renderer process
 * 3. Copy the current state to the in-memory state stored in lastSavedState.ts
 *    so that when the user saves the data, we can compare the changes the user made since the last save
 * 4. Return the app data
 * @param event event object
 * @param graphId id of the graph that was updated by the user
 * @returns App data read from the database, which will be sent to the renderer process
 */
export async function getData(_event: IpcMainInvokeEvent, graphId: string): Promise<GetDataReturnType> {
    // TODO: split function into different layers/services for easier testing

    const graph = getGraphFromDb(graphId);
    const nodes = getNodesFromDb(graphId);
    const edges = getEdgesFromDb(graphId);
    const settingsArr = getSettingsFromDb();
    const settingsObj: Partial<SettingsObj> = {};
    for (const setting of settingsArr) {
        settingsObj[setting.key as keyof SettingsObj] = JSON.parse(setting.value);
    }

    // --------------------------------------------------------------------------------------------------

    updateLastSavedState(graphId, graph.name, nodes, edges, settingsObj as SettingsObj);

    // TODO: Change return value to return a promise which rejects when something failed
    return {
        nodes: nodes,
        edges: edges,
        settings: settingsObj as SettingsObj,
    };
}

function getGraphFromDb(graphId: string) {
    try {
        const graph = sqlStatements.selectGraphsStmt.get(graphId);
        return GraphSchemaDB.parse(graph);
    } catch (e) {
        console.error("ERROR: Error occured while reading from graphs table.\n", e);
    }
}

function getNodesFromDb(graphId: string) {
    try {
        const nodes: WorkItemNode[] = sqlStatements.selectItemsStmt.all(graphId).map((item) => {
            const assertedWorkItem = WorkItemSchemaDB.parse(item);

            return createWorkItemNode(
                assertedWorkItem.id,
                createNewDataObj(assertedWorkItem.label, assertedWorkItem.notes, assertedWorkItem.currentStatus),
            );
        });
        return nodes;
    } catch (e) {
        console.error("ERROR: Error occured while reading from nodes table.\n", e);
    }
}

function getEdgesFromDb(graphId: string) {
    try {
        const edges: Edge[] = sqlStatements.selectEdgesStmt.all(graphId).map((pcr) => {
            const assertedParentChildRelationship = ParentChildRelationshipSchemaDB.parse(pcr);

            return createWorkItemEdge(
                assertedParentChildRelationship.id,
                assertedParentChildRelationship.source,
                assertedParentChildRelationship.target,
            );
        });
        return edges;
    } catch (e) {
        console.error("ERROR: Error occured while reading from parentChildRelationship table.\n", e);
    }
}

function getSettingsFromDb() {
    try {
        return db
            .prepare("SELECT * FROM settings")
            .all()
            .map((setting) => SettingsSchemaDB.parse(setting));
    } catch (e) {
        console.error("ERROR: Error occured while reading from graphs table.\n", e);
    }
}
