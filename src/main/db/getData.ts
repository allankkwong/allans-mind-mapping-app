import type { GetDataReturnType } from "@/types/getDataReturnType.ts";
import { WorkItemNode, createWorkItemNode, createNewDataObj } from "@/types/workItemNode";
import { db } from "./db.ts";
import {
    WorkItemSchemaDB,
    type WorkItemDB,
    ParentChildRelationshipSchemaDB,
    type ParentChildRelationshipDB,
    SettingsObj,
    Setting,
    SettingsSchemaDB,
} from "@/types/schema.ts";
import { Edge, MarkerType, type XYPosition } from "@xyflow/react";
import { createWorkItemEdge } from "@/types/WorkItemEdge.ts";
import { updateLastSavedState } from "@/main/lastSavedState.ts";

// Read data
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

    console.log("settingsObj:", settingsObj);
    updateLastSavedState(nodes, edges, settingsObj as SettingsObj);

    return {
        nodes: nodes,
        edges: edges,
        settings: settingsObj as SettingsObj,
    };
}
