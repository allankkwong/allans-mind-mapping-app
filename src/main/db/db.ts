import Database from "better-sqlite3";
import path from "path";
import { app } from "electron";
import type { Edge, XYPosition } from "@xyflow/react";
import { v7 as uuidv7 } from "uuid";

import { CurrentState } from "@/types/currentState.ts";

import {
    WorkItemSchemaDB,
    WorkItemDB,
    ParentChildRelationshipSchemaDB,
    ParentChildRelationshipDB,
} from "@/renderer/schema";
import type { WorkItemNode } from "@/types/workItemNode";
import { updateLastSavedState } from "@/main/lastSavedState.ts";

// Store DB in userData folder
const dbPath: string = path.join(app.getPath("userData"), "app.db");
// Open (or create) an SQLite database file
const db = new Database(dbPath);
console.log(app.getPath("userData"));
console.log(dbPath);

// Check whether the table already exists
const itemsTableExists = db
    .prepare(
        `
        SELECT name
        FROM sqlite_master
        WHERE type = 'table' AND name = ?
    `,
    )
    .get("items");
const pcrTableExists = db
    .prepare(
        `
        SELECT name
        FROM sqlite_master
        WHERE type = 'table' AND name = ?
    `,
    )
    .get("parent_child_relationships");

if (!itemsTableExists && !pcrTableExists) {
    // Create the tables
    try {
        db.exec(
            `
        CREATE TABLE IF NOT EXISTS items (
        id TEXT PRIMARY KEY NOT NULL, 
        label TEXT NOT NULL, 
        notes TEXT NOT NULL DEFAULT '',
        current_state TEXT NOT NULL DEFAULT 'UNRESOLVED'
            CHECK (current_state IN ('UNRESOLVED', 'RESOLVED', 'LATER')), 
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, 
        last_updated TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)
        `,
        );
    } catch (e) {
        console.error("ERROR: Error happened while creating item table.");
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
        console.error("ERROR: Error happened while creating parent_child_relationships table.");
    }

    // seed database
    const itemId1: string = uuidv7();
    const itemId2: string = uuidv7();
    const itemId3: string = uuidv7();

    try {
        const updateItems = db.prepare("INSERT INTO items (id, label, notes, current_state) VALUES (?, ?, ?, ?)");
        updateItems.run(itemId1, "lose weight", "", CurrentState.UNRESOLVED);
        updateItems.run(itemId2, "exercise", "", CurrentState.RESOLVED);
        updateItems.run(itemId3, "on diet", "", CurrentState.LATER);
    } catch (e) {
        console.error("ERROR: Error happened while adding work items into database while seeding");
    }

    try {
        const updateEdges = db.prepare("INSERT INTO parent_child_relationships (id, source, target) VALUES (?, ?, ?)");
        updateEdges.run(uuidv7(), itemId1, itemId2);
        updateEdges.run(uuidv7(), itemId1, itemId3);
    } catch (e) {
        console.error("ERROR: Error happened while adding edges into database while seeding");
    }
}

export type ItemsEdges = {
    nodes: WorkItemNode[];
    edges: Edge[];
};

// Read data
export async function getItemsEdges(): Promise<ItemsEdges> {
    const position: XYPosition = { x: 0, y: 0 };
    const edgeType: string = "default";

    const nodes: WorkItemNode[] = db
        .prepare("SELECT id, label, notes, current_state FROM items")
        .all()
        .map((item) => {
            WorkItemSchemaDB.parse(item);
            const assertedWorkItemSchema = item as WorkItemDB;
            return {
                id: String(assertedWorkItemSchema.id),
                data: {
                    label: assertedWorkItemSchema.label,
                    notes: assertedWorkItemSchema.notes,
                    currentState: assertedWorkItemSchema.current_state,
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
                animated: true,
            };
        });

    updateLastSavedState(nodes, edges);

    return {
        nodes: nodes,
        edges: edges,
    };
}
