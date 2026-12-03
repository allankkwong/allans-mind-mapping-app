import path from "path";
import { app } from "electron";
import { DatabaseSync } from "node:sqlite";

import { createTables } from "./initialize-database/createTables.ts";
import { seedDatabase } from "./initialize-database/seedDatabase.ts";
import { createReusableSqlStatements } from "./createReusableSqlStatements.ts";

// Store DB in userData folder
const dbPath = app.isPackaged
    ? path.join(app.getPath("userData"), "app.db") // Production
    : path.join(app.getPath("userData"), "dev.db"); // Development

// Open (or create) an SQLite database file
export const db = new DatabaseSync(dbPath);

db.exec("PRAGMA journal_mode = WAL;");

const allTablesExist = isTablesExist(["graphs", "items", "parentChildRelationships", "settings"]);

createTables();
export const sqlStatements = createReusableSqlStatements();
if (!allTablesExist) {
    seedDatabase();
}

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
