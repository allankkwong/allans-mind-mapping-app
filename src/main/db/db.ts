import Database from "better-sqlite3";
import path from "path";
import { app } from "electron";

import { createTables } from "./initialize-database/createTables.ts";
import { seedDatabase } from "./initialize-database/seedDatabase.ts";
import { createReusableSqlStatements } from "./createReusableSqlStatements.ts";

// Store DB in userData folder
const dbPath: string = path.join(app.getPath("userData"), "app.db");

// Open (or create) an SQLite database file
export const db = new Database(dbPath);

db.pragma("journal_mode = WAL");

// const allTablesExist = isTablesExist(["graphs", "items", "parentChildRelationships", "settings"]);

createTables();
export const sqlStatements = createReusableSqlStatements();
seedDatabase();

// Check whether the table already exists
// function isTablesExist(tables: string[]): boolean {
//     for (const table of tables) {
//         const tableExist = db
//             .prepare(
//                 `
//                 SELECT name
//                 FROM sqlite_master
//                 WHERE type = 'table' AND name = ?
//             `,
//             )
//             .get(table);
//         if (!tableExist) {
//             return false;
//         }
//     }
//     return true;
// }
