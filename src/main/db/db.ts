import Database from "better-sqlite3";
import path from "path";
import { app, type IpcMainInvokeEvent } from "electron";
import { Edge, MarkerType, type XYPosition } from "@xyflow/react";
import { v7 as uuidv7 } from "uuid";

import { CurrentStatus } from "@/types/currentStatus.ts";
import { compareOldVsNewState, type StateChange } from "../lastSavedState.ts";
import {
    WorkItemSchemaDB,
    type WorkItemDB,
    ParentChildRelationshipSchemaDB,
    type ParentChildRelationshipDB,
    SettingsObj,
    Setting,
    SettingsSchemaDB,
} from "@/types/schema.ts";
import { WorkItemNode, WorkItemNodeData, createWorkItemNode, createNewDataObj } from "@/types/workItemNode";
import { createWorkItemEdge } from "@/types/WorkItemEdge.ts";
import { updateLastSavedState } from "@/main/lastSavedState.ts";
import type { GetDataReturnType } from "@/types/getDataReturnType.ts";
import { Direction } from "@/types/direction.ts";

// Store DB in userData folder
const dbPath: string = path.join(app.getPath("userData"), "app.db");
// Open (or create) an SQLite database file
const db = new Database(dbPath);

db.pragma("journal_mode = WAL");

// Check whether the table already exists
function isTablesExist(tables: string[]): boolean {
    for (const table of tables) {
        const tableExist = db
            .prepare(
                `
                SELECT name
                FROM sqlite_master
                WHERE type = 'table' AND name = ?
            `,
            )
            .get(table);
        if (!tableExist) {
            return false;
        }
    }
    return true;
}
// const allTablesExist = isTablesExist(["graphs", "items", "parentChildRelationships"]);
const allTablesExist = isTablesExist(["items", "parentChildRelationships", "settings"]);

// Create the tables
// try {
//     db.exec(
//         `
//         CREATE TABLE IF NOT EXISTS graphs (
//         id TEXT PRIMARY KEY NOT NULL,
//         name TEXT NOT NULL,
//         createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
//         lastUpdated TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)
//         `,
//     );
// } catch (e) {
//     console.error("ERROR: Error happened while creating graphs table.");
// }

try {
    // db.exec(
    //     `
    //     CREATE TABLE IF NOT EXISTS items (
    //     id TEXT PRIMARY KEY NOT NULL,
    //     label TEXT NOT NULL,
    //     notes TEXT NOT NULL DEFAULT '',
    //     currentStatus TEXT NOT NULL DEFAULT 'UNRESOLVED'
    //         CHECK (currentStatus IN ('UNRESOLVED', 'RESOLVED', 'LATER')),
    //     graphId TEXT NOT NULL,
    //     createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    //     lastUpdated TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    //     FOREIGN KEY (graphId)
    //         REFERENCES graphs(id))
    //     `,
    // );
    db.exec(
        `
        CREATE TABLE IF NOT EXISTS items (
        id TEXT PRIMARY KEY NOT NULL,
        label TEXT NOT NULL,
        notes TEXT NOT NULL DEFAULT '',
        currentStatus TEXT NOT NULL DEFAULT 'UNRESOLVED'
            CHECK (currentStatus IN ('UNRESOLVED', 'RESOLVED', 'LATER')),
        createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        lastUpdated TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)
        `,
    );
} catch (e) {
    console.error("ERROR: Error happened while creating item table.\n", e);
}

try {
    db.exec(
        `
        CREATE TABLE IF NOT EXISTS parentChildRelationships (
        id TEXT PRIMARY KEY NOT NULL,
        source TEXT NOT NULL,
        target TEXT NOT NULL,
        FOREIGN KEY (source)
            REFERENCES items(id),
        FOREIGN KEY (target)
            REFERENCES items(id))
        `,
    );
} catch (e) {
    console.error("ERROR: Error happened while creating parentChildRelationships table.\n", e);
}

try {
    db.exec(`
        CREATE TABLE IF NOT EXISTS settings (
            key TEXT PRIMARY KEY NOT NULL,
            value TEXT NOT NULL)
        `);
} catch (e) {
    console.error("ERROR: Error happened while creating settings table.\n", e);
}

// create reusable SQL statements
const insertItemsStmt = db.prepare("INSERT INTO items (id, label, notes, currentStatus) VALUES (?, ?, ?, ?)");
const insertEdgesStmt = db.prepare("INSERT INTO parentChildRelationships (id, source, target) VALUES (?, ?, ?)");
const upsertSettingsStmt = db.prepare(`
        INSERT INTO settings (key, value)
        VALUES (?, ?)
        ON CONFLICT(key)
        DO UPDATE SET value = excluded.value
    `);
const updateItemsStmt = db.prepare(`
        UPDATE items
        SET label = ?, notes = ?, currentStatus = ?, lastUpdated = CURRENT_TIMESTAMP
        WHERE id = ?
    `);
const updateEdgesStmt = db.prepare(`
        UPDATE parentChildRelationships
        SET source = ?, target = ?
        WHERE id = ?
    `);
const deleteItemsStmt = db.prepare("DELETE FROM items WHERE id = ?");
const deleteEdgesStmt = db.prepare("DELETE FROM parentChildRelationships WHERE id = ?");

if (!allTablesExist) {
    // seed database
    const position: XYPosition = { x: 0, y: 0 };

    const loseWeightId: string = uuidv7();
    const exerciseId: string = uuidv7();
    const onDietId: string = uuidv7();

    const nodes = [
        {
            id: loseWeightId,
            data: {
                label: "lose weight",
                notes: "",
                currentStatus: CurrentStatus.UNRESOLVED,
            },
            position,
        },
        {
            id: exerciseId,
            data: {
                label: "exercise",
                notes: "",
                currentStatus: CurrentStatus.RESOLVED,
            },
            position,
        },
        {
            id: onDietId,
            data: {
                label: "on diet",
                notes: "",
                currentStatus: CurrentStatus.LATER,
            },
            position,
        },
    ];

    try {
        // insertItemsStmt.run(itemId1, "lose weight", "", CurrentStatus.UNRESOLVED);
        // insertItemsStmt.run(itemId2, "exercise", "", CurrentStatus.RESOLVED);
        // insertItemsStmt.run(itemId3, "on diet", "", CurrentStatus.LATER);
        for (const node of nodes) {
            insertItemsStmt.run(node.id, node.data.label, node.data.notes, node.data.currentStatus);
        }
    } catch (e) {
        console.error("ERROR: Error happened while seeding. Unable to add work items into database.\n", e);
    }

    const edges = [
        { id: uuidv7(), source: exerciseId, target: loseWeightId },
        { id: uuidv7(), source: onDietId, target: loseWeightId },
    ];
    try {
        // insertEdgesStmt.run(uuidv7(), itemId2, itemId1);
        // insertEdgesStmt.run(uuidv7(), itemId1, itemId3);
        for (const edge of edges) {
            insertEdgesStmt.run(edge.id, edge.source, edge.target);
        }
    } catch (e) {
        console.error("ERROR: Error happened while seeding. Unable to add edges into database.\n", e);
    }

    const settings: Setting[] = [
        { key: "isApplyColor", value: false },
        { key: "isAutoLayout", value: false },
        { key: "direction", value: Direction.BT },
    ];
    try {
        for (const setting of settings) {
            upsertSettingsStmt.run(setting.key, JSON.stringify(setting.value));
        }
    } catch (e) {
        console.error("ERROR: Error happened while seeding. Unable to add settings into database.\n", e);
    }

    const settingsObj: Partial<SettingsObj> = {};
    for (const setting of settings) {
        settingsObj[setting.key as keyof SettingsObj] = setting.value;
    }
    updateLastSavedState(nodes, edges, settingsObj as SettingsObj);
}

// Read data
export async function getData(): Promise<GetDataReturnType> {
    const position: XYPosition = { x: 0, y: 0 };
    const edgeType: string = "default";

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
            return {
                id: assertedParentChildRelationship.id,
                source: assertedParentChildRelationship.source,
                target: assertedParentChildRelationship.target,
                type: edgeType,
                markerEnd: {
                    type: MarkerType.ArrowClosed,
                    color: "#555",
                    width: 20,
                    height: 20,
                },
            };
        });

    const settingsArr = db
        .prepare("SELECT * FROM settings")
        .all()
        .map((setting) => SettingsSchemaDB.parse(setting));

    const settingsObj: Partial<SettingsObj> = {};
    for (const setting of settingsArr) {
        settingsObj[setting.key as keyof SettingsObj] = JSON.parse(setting.value);
    }

    const nodes: WorkItemNode[] = db
        .prepare("SELECT id, label, notes, currentStatus FROM items")
        .all()
        .map((item) => {
            WorkItemSchemaDB.parse(item);
            const assertedWorkItem = item as WorkItemDB;

            return createWorkItemNode(
                assertedWorkItem.id,
                createNewDataObj(assertedWorkItem.label, assertedWorkItem.notes, assertedWorkItem.currentStatus),
                (settingsObj as SettingsObj).direction,
            );
            // return new WorkItemNode(
            //     assertedWorkItem.id,
            //     new WorkItemNodeData(assertedWorkItem.label, assertedWorkItem.notes, assertedWorkItem.currentStatus),
            //     (settingsObj as SettingsObj).direction,
            // );
        });

    console.log("settingsObj:", settingsObj);
    updateLastSavedState(nodes, edges, settingsObj as SettingsObj);

    return {
        nodes: nodes,
        edges: edges,
        settings: settingsObj as SettingsObj,
    };
}

//
/**
 * Save data to database
 * @param newNodes nodes received from frontend after user saved their progress
 * @param newEdges edges received from frontend after user saved their progress
 * @returns true if the SQL transaction is successful, false otherwise
 */
export async function saveData(
    _event: IpcMainInvokeEvent,
    newNodes: WorkItemNode[],
    newEdges: Edge[],
    newSettingsObj: SettingsObj,
    // newIsApplyColor: boolean,
    // newIsAutoLayout: boolean,
): Promise<boolean> {
    // 1. TODO: validate data from frontend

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

        return true;
    } catch (e) {
        console.error("ERROR: Transaction failed.\n", e);
        return false;
    }
}
