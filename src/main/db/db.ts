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
export const db = new Database(dbPath);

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
export const insertItemsStmt = db.prepare("INSERT INTO items (id, label, notes, currentStatus) VALUES (?, ?, ?, ?)");
export const insertEdgesStmt = db.prepare("INSERT INTO parentChildRelationships (id, source, target) VALUES (?, ?, ?)");
export const upsertSettingsStmt = db.prepare(`
        INSERT INTO settings (key, value)
        VALUES (?, ?)
        ON CONFLICT(key)
        DO UPDATE SET value = excluded.value
    `);
export const updateItemsStmt = db.prepare(`
        UPDATE items
        SET label = ?, notes = ?, currentStatus = ?, lastUpdated = CURRENT_TIMESTAMP
        WHERE id = ?
    `);
export const updateEdgesStmt = db.prepare(`
        UPDATE parentChildRelationships
        SET source = ?, target = ?
        WHERE id = ?
    `);
export const deleteItemsStmt = db.prepare("DELETE FROM items WHERE id = ?");
export const deleteEdgesStmt = db.prepare("DELETE FROM parentChildRelationships WHERE id = ?");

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
        for (const node of nodes) {
            insertItemsStmt.run(node.id, node.data.label, node.data.notes, node.data.currentStatus);
        }
    } catch (e) {
        console.error("ERROR: Error happened while seeding. Unable to add work items into database.\n", e);
    }

    const edges = [
        { id: uuidv7(), source: loseWeightId, target: exerciseId },
        { id: uuidv7(), source: loseWeightId, target: onDietId },
    ];
    try {
        for (const edge of edges) {
            insertEdgesStmt.run(edge.id, edge.source, edge.target);
        }
    } catch (e) {
        console.error("ERROR: Error happened while seeding. Unable to add edges into database.\n", e);
    }

    const settings: Setting[] = [
        { key: "isApplyColor", value: false },
        { key: "isAutoLayout", value: false },
        { key: "direction", value: Direction.TB },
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
