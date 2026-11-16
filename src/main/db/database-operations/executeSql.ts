import BetterSqlite3 from "better-sqlite3";

export function executeSql(name: string, stmt: BetterSqlite3.Statement<unknown[], unknown>, ...params: unknown[]) {
    try {
        return stmt.run(...params);
    } catch (error) {
        console.error(`SQL execution failed: ${name}`);
        console.error("SQL:", stmt.source);
        console.error("Parameters:", params);
        throw error;
    }
}
