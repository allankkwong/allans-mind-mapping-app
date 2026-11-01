import Database from "better-sqlite3";
import path from "path";
import { app, type IpcMainInvokeEvent } from "electron";
import { type Edge, MarkerType, type XYPosition } from "@xyflow/react";
import { v7 as uuidv7 } from "uuid";

import { CurrentStatus } from "@/types/currentStatus.ts";
import { compareOldVsNewState, type StateChange } from "../lastSavedState.ts";
import {
    WorkItemSchemaDB,
    WorkItemDB,
    ParentChildRelationshipSchemaDB,
    ParentChildRelationshipDB,
} from "@/types/schema.ts";
import type { WorkItemNode } from "@/types/workItemNode";
import { updateLastSavedState, lastSavedIsApplyColor, lastSavedIsAutoLayout } from "@/main/lastSavedState.ts";
import type { GetDataReturnType } from "@/types/getDataReturnType.ts";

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
// const allTablesExist = isTablesExist(["graphs", "items", "parent_child_relationships"]);
const allTablesExist = isTablesExist(["items", "parent_child_relationships", "settings"]);

// Create the tables
// try {
//     db.exec(
//         `
//         CREATE TABLE IF NOT EXISTS graphs (
//         id TEXT PRIMARY KEY NOT NULL,
//         name TEXT NOT NULL,
//         created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
//         last_updated TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)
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
    //     current_status TEXT NOT NULL DEFAULT 'UNRESOLVED'
    //         CHECK (current_status IN ('UNRESOLVED', 'RESOLVED', 'LATER')),
    //     graph_id TEXT NOT NULL,
    //     created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    //     last_updated TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    //     FOREIGN KEY (graph_id)
    //         REFERENCES graphs(id))
    //     `,
    // );
    db.exec(
        `
        CREATE TABLE IF NOT EXISTS items (
        id TEXT PRIMARY KEY NOT NULL,
        label TEXT NOT NULL,
        notes TEXT NOT NULL DEFAULT '',
        current_status TEXT NOT NULL DEFAULT 'UNRESOLVED'
            CHECK (current_status IN ('UNRESOLVED', 'RESOLVED', 'LATER')),
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        last_updated TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)
        `,
    );
} catch (e) {
    console.error("ERROR: Error happened while creating item table.\n", e);
}

try {
    db.exec(
        `
        CREATE TABLE IF NOT EXISTS parent_child_relationships (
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
    console.error("ERROR: Error happened while creating parent_child_relationships table.\n", e);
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
const insertItemsStmt = db.prepare("INSERT INTO items (id, label, notes, current_status) VALUES (?, ?, ?, ?)");
const insertEdgesStmt = db.prepare("INSERT INTO parent_child_relationships (id, source, target) VALUES (?, ?, ?)");
const upsertSettingsStmt = db.prepare(`
        INSERT INTO settings (key, value)
        VALUES (?, ?)
        ON CONFLICT(key)
        DO UPDATE SET value = excluded.value
    `);
const updateItemsStmt = db.prepare(`
        UPDATE items
        SET label = ?, notes = ?, current_status = ?, last_updated = CURRENT_TIMESTAMP
        WHERE id = ?
    `);
const updateEdgesStmt = db.prepare(`
        UPDATE parent_child_relationships
        SET source = ?, target = ?
        WHERE id = ?
    `);
const deleteItemsStmt = db.prepare("DELETE FROM items WHERE id = ?");
const deleteEdgesStmt = db.prepare("DELETE FROM parent_child_relationships WHERE id = ?");

if (!allTablesExist) {
    // seed database
    const position: XYPosition = { x: 0, y: 0 };

    const itemId1: string = uuidv7();
    const itemId2: string = uuidv7();
    const itemId3: string = uuidv7();

    const nodes = [
        {
            id: itemId1,
            data: {
                label: "lose weight",
                notes: "",
                currentStatus: CurrentStatus.UNRESOLVED,
            },
            position,
        },
        {
            id: itemId2,
            data: {
                label: "exercise",
                notes: "",
                currentStatus: CurrentStatus.RESOLVED,
            },
            position,
        },
        {
            id: itemId3,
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
        { id: uuidv7(), source: itemId2, target: itemId1 },
        { id: uuidv7(), source: itemId3, target: itemId1 },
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

    try {
        upsertSettingsStmt.run("apply_color", "false");
        upsertSettingsStmt.run("auto_layout", "false");
    } catch (e) {
        console.error("ERROR: Error happened while seeding. Unable to add settings into database.\n", e);
    }

    updateLastSavedState(nodes, edges, false, false);
}

// Read data
export async function getData(): Promise<GetDataReturnType> {
    const position: XYPosition = { x: 0, y: 0 };
    const edgeType: string = "default";

    const nodes: WorkItemNode[] = db
        .prepare("SELECT id, label, notes, current_status FROM items")
        .all()
        .map((item) => {
            WorkItemSchemaDB.parse(item);
            const assertedWorkItemSchema = item as WorkItemDB;
            return {
                id: String(assertedWorkItemSchema.id),
                data: {
                    label: assertedWorkItemSchema.label,
                    notes: assertedWorkItemSchema.notes,
                    currentStatus: assertedWorkItemSchema.current_status,
                },
                position,
            };
        });

    const edges: Edge[] = db
        .prepare("SELECT * FROM parent_child_relationships")
        .all()
        .map((pcr) => {
            ParentChildRelationshipSchemaDB.parse(pcr);
            const assertedParentChildRelationship = pcr as ParentChildRelationshipDB;
            return {
                id: String(assertedParentChildRelationship.id),
                source: String(assertedParentChildRelationship.source),
                target: String(assertedParentChildRelationship.target),
                type: edgeType,
                markerEnd: {
                    type: MarkerType.ArrowClosed,
                    color: "#555",
                    width: 20,
                    height: 20,
                },
            };
        });

    const settingsArr = db.prepare("SELECT * FROM settings").all();
    const settingsObj: Record<string, any> = {};
    for (const setting of settingsArr) {
        settingsObj[setting.key] = JSON.parse(setting.value);
    }

    console.log("settingsObj:", settingsObj);
    updateLastSavedState(nodes, edges, settingsObj.apply_color, settingsObj.auto_layout);

    return {
        nodes: nodes,
        edges: edges,
        settings: settingsObj,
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
    newIsApplyColor: boolean,
    newIsAutoLayout: boolean,
): Promise<boolean> {
    // 1. TODO: validate data from frontend

    // 2. compare old vs. new
    const changesSinceLastSave: StateChange = compareOldVsNewState(newNodes, newEdges);

    // 3. Perform INSERT/UPDATE/DELETE in a SQL transaction.
    // Create a transaction
    const transaction = db.transaction((changes: StateChange) => {
        console.log("newIsApplyColor:", newIsApplyColor);
        console.log("newIsAutoLayout:", newIsAutoLayout);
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

        if (lastSavedIsApplyColor !== newIsApplyColor) {
            upsertSettingsStmt.run("apply_color", JSON.stringify(newIsApplyColor));
        }

        if (lastSavedIsAutoLayout !== newIsAutoLayout) {
            upsertSettingsStmt.run("auto_layout", JSON.stringify(newIsAutoLayout));
        }
    });

    // Execute the transaction
    try {
        transaction(changesSinceLastSave);

        console.log("Transaction performed successfully!");
        updateLastSavedState(newNodes, newEdges, newIsApplyColor, newIsAutoLayout);

        return true;
    } catch (e) {
        console.error("ERROR: Transaction failed.\n", e);
        return false;
    }
}
