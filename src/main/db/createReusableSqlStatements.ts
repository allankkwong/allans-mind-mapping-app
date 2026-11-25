import { db } from "./db.ts";

export function createReusableSqlStatements() {
    return {
        insertGraphsStmt: db.prepare("INSERT INTO graphs (id, title) VALUES (?, ?)"),
        insertItemsStmt: db.prepare(
            "INSERT INTO items (id, label, notes, currentStatus, graphId) VALUES (?, ?, ?, ?, ?)",
        ),
        insertEdgesStmt: db.prepare(
            "INSERT INTO parentChildRelationships (id, source, target, graphId) VALUES (?, ?, ?, ?)",
        ),

        upsertSettingsStmt: db.prepare(`
            INSERT INTO settings (key, value)
            VALUES (?, ?)
            ON CONFLICT(key)
            DO UPDATE SET value = excluded.value
        `),

        updateGraphsStmt: db.prepare(`
            UPDATE graphs
            SET title = ?, lastUpdated = CURRENT_TIMESTAMP
            WHERE id = ?
        `),
        updateItemsStmt: db.prepare(`
            UPDATE items
            SET label = ?, notes = ?, currentStatus = ?, graphId = ?, lastUpdated = CURRENT_TIMESTAMP
            WHERE id = ?
        `),
        updateEdgesStmt: db.prepare(`
            UPDATE parentChildRelationships
            SET source = ?, target = ?, graphId = ?
            WHERE id = ?
        `),

        deleteItemsStmt: db.prepare("DELETE FROM items WHERE id = ?"),
        deleteEdgesStmt: db.prepare("DELETE FROM parentChildRelationships WHERE id = ?"),
        deleteGraphsStmt: db.prepare("DELETE FROM graphs WHERE id = ?"),

        selectItemsStmt: db.prepare("SELECT id, label, notes, currentStatus FROM items WHERE graphId = ?"),
        selectEdgesStmt: db.prepare("SELECT id, source, target FROM parentChildRelationships WHERE graphId = ?"),
        selectGraphStmt: db.prepare("SELECT id, title FROM graphs WHERE id = ?"),
        selectAllGraphsStmt: db.prepare("SELECT id, title FROM graphs"),
        selectSettingsStmt: db.prepare("SELECT * FROM settings"),
        globalSearchStmt: db.prepare(`
            SELECT items.id AS id, items.label AS label, graphs.id AS graphId, graphs.title AS graphTitle
            FROM items
            LEFT JOIN graphs ON items.graphId = graphs.id
            WHERE label LIKE concat('%', ?,'%')
        `),
    };
}
