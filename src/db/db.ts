import Database from "better-sqlite3";
import path from "path";
import { app } from "electron";
import type { Edge, Node, XYPosition } from "@xyflow/react";
import { z } from "zod";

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
    db.exec(
        `
    CREATE TABLE IF NOT EXISTS items (
    id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL, 
    label TEXT NOT NULL, 
    current_state TEXT NOT NULL DEFAULT 'unresolved'
        CHECK (current_state IN ('unresolved', 'resolved', 'later')), 
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, 
    last_updated TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)
    `,
    );

    db.exec(
        `
    CREATE TABLE IF NOT EXISTS parent_child_relationships (
    pcr_id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
    parent_id INTEGER NOT NULL,
    child_id INTEGER NOT NULL,
    FOREIGN KEY (parent_id)
        REFERENCES items(id),
    FOREIGN KEY (child_id)
        REFERENCES items(id))
    `,
    );

    // seed database
    const updateItems = db.prepare("INSERT INTO items (label, current_state) VALUES (?, ?)");
    updateItems.run("lose weight", "unresolved");
    updateItems.run("exercise", "resolved");
    updateItems.run("on diet", "unresolved");

    const updateEdges = db.prepare("INSERT INTO parent_child_relationships (parent_id, child_id) VALUES (?, ?)");
    updateEdges.run(1, 2);
    updateEdges.run(1, 3);
}

type CurrentState = "unresolved" | "resolved" | "later";

const ItemSchema = z.strictObject({
    id: z.int().positive(),
    label: z.string(),
    current_state: z.enum(["unresolved", "resolved", "later"]),
});

type Item = z.infer<typeof ItemSchema>;

const PcrSchema = z.strictObject({
    pcr_id: z.int().positive(),
    parent_id: z.int().positive(),
    child_id: z.int().positive(),
});
type Pcr = z.infer<typeof PcrSchema>;

type ItemsEdges = {
    nodes: Node[];
    edges: Edge[];
};
// Read data
export async function getItemsEdges(): Promise<ItemsEdges> {
    const position: XYPosition = { x: 0, y: 0 };
    const edgeType: string = "default";

    const nodes: Node[] = db
        .prepare("SELECT id, label, current_state FROM items")
        .all()
        .map((item) => {
            ItemSchema.parse(item);
            const assertedNode = item as Item;
            return {
                id: String(assertedNode.id),
                data: {
                    label: assertedNode.label,
                    currentState: assertedNode.current_state,
                },
                position,
            };
        });

    const edges: Edge[] = db
        .prepare("SELECT * FROM parent_child_relationships")
        .all()
        .map((pcr) => {
            PcrSchema.parse(pcr);
            const assertedPcr = pcr as Pcr;
            return {
                id: String(assertedPcr.pcr_id),
                source: String(assertedPcr.parent_id),
                target: String(assertedPcr.child_id),
                type: edgeType,
                animated: true,
            };
        });

    console.log("nodes", nodes);
    console.log("edges", edges);

    return {
        nodes: nodes,
        edges: edges,
    };
}

function addItem(label, currentState) {
    const updateItem = db.prepare("INSERT INTO items (label, current_state) VALUES (?, ?)");
    updateItem.run(label, currentState);
}
