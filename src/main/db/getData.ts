import type { GetDataReturnType } from "@/types/getDataReturnType.ts";
import { WorkItemNode, createWorkItemNode, createNewDataObj } from "@/types/workItemNode";
import { db } from "./db.ts";
import {
    WorkItemSchemaDB,
    type WorkItemDB,
    ParentChildRelationshipSchemaDB,
    type ParentChildRelationshipDB,
    SettingsObj,
    SettingsSchemaDB,
} from "@/types/schema.ts";
import { Edge } from "@xyflow/react";
import { createWorkItemEdge } from "@/types/WorkItemEdge.ts";
import { updateLastSavedState } from "@/main/lastSavedState.ts";

/**
 * This function does the following:
 * 1. Read app data from the database
 * 2. Check whether the data received from database satisfies the schema defined in Zod
 * 3. Convert the format of the data to match the data format required by the renderer process
 * 3. Copy the current state to the in-memory state stored in lastSavedState.ts
 *    so that when the user saves the data, we can compare the changes the user made since the last save
 * 4. Return the app data
 * @returns App data read from the database, which will be sent to the renderer process
 */
export async function getData(): Promise<GetDataReturnType> {
    const nodes: WorkItemNode[] = db
        .prepare("SELECT id, label, notes, currentStatus FROM items")
        .all()
        .map((item) => {
            WorkItemSchemaDB.parse(item);
            const assertedWorkItem = item as WorkItemDB;

            return createWorkItemNode(
                assertedWorkItem.id,
                createNewDataObj(assertedWorkItem.label, assertedWorkItem.notes, assertedWorkItem.currentStatus),
            );
        });

    const edges: Edge[] = db
        .prepare("SELECT * FROM parentChildRelationships")
        .all()
        .map((pcr) => {
            ParentChildRelationshipSchemaDB.parse(pcr);
            const assertedParentChildRelationship = pcr as ParentChildRelationshipDB;

            return createWorkItemEdge(
                assertedParentChildRelationship.id,
                assertedParentChildRelationship.source,
                assertedParentChildRelationship.target,
            );
        });

    const settingsArr = db
        .prepare("SELECT * FROM settings")
        .all()
        .map((setting) => SettingsSchemaDB.parse(setting));

    const settingsObj: Partial<SettingsObj> = {};
    for (const setting of settingsArr) {
        settingsObj[setting.key as keyof SettingsObj] = JSON.parse(setting.value);
    }

    updateLastSavedState(nodes, edges, settingsObj as SettingsObj);

    // TODO: Change return value to return a promise which rejects when something failed
    return {
        nodes: nodes,
        edges: edges,
        settings: settingsObj as SettingsObj,
    };
}
