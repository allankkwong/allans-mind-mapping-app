import { db } from "../db.ts";

export function createTables() {
    try {
        db.exec(
            `
        CREATE TABLE IF NOT EXISTS graphs (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        lastUpdated TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)
        `,
        );
    } catch (e) {
        console.error('ERROR: Error happened while creating "graphs" table.');
    }

    try {
        db.exec(
            `
        CREATE TABLE IF NOT EXISTS items (
        id TEXT PRIMARY KEY NOT NULL,
        label TEXT NOT NULL,
        notes TEXT NOT NULL DEFAULT '',
        currentStatus TEXT NOT NULL DEFAULT 'UNRESOLVED'
            CHECK (currentStatus IN ('UNRESOLVED', 'RESOLVED', 'LATER')),
        graphId TEXT NOT NULL,
        createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        lastUpdated TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (graphId)
            REFERENCES graphs(id))
        `,
        );
        // db.exec(
        //     `
        //     CREATE TABLE IF NOT EXISTS items (
        //     id TEXT PRIMARY KEY NOT NULL,
        //     label TEXT NOT NULL,
        //     notes TEXT NOT NULL DEFAULT '',
        //     currentStatus TEXT NOT NULL DEFAULT 'UNRESOLVED'
        //         CHECK (currentStatus IN ('UNRESOLVED', 'RESOLVED', 'LATER')),
        //     createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        //     lastUpdated TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)
        //     `,
        // );
    } catch (e) {
        console.error('ERROR: Error happened while creating "items" table.\n', e);
    }

    try {
        db.exec(
            `
        CREATE TABLE IF NOT EXISTS parentChildRelationships (
        id TEXT PRIMARY KEY NOT NULL,
        source TEXT NOT NULL,
        target TEXT NOT NULL,
        graphId TEXT NOT NULL,
        FOREIGN KEY (source)
            REFERENCES items(id),
        FOREIGN KEY (target)
            REFERENCES items(id),
        FOREIGN KEY (graphId)
            REFERENCES graphs(id))
        `,
        );
    } catch (e) {
        console.error('ERROR: Error happened while creating "parentChildRelationships" table.\n', e);
    }

    try {
        db.exec(`
        CREATE TABLE IF NOT EXISTS settings (
            key TEXT PRIMARY KEY NOT NULL,
            value TEXT NOT NULL)
        `);
    } catch (e) {
        console.error('ERROR: Error happened while creating "settings" table.\n', e);
    }
}
