import { StatementSync, type SQLInputValue } from "node:sqlite";

export function executeSql(name: string, stmt: StatementSync, ...params: SQLInputValue[]) {
    try {
        return stmt.run(...params);
    } catch (error) {
        console.error(`SQL execution failed: ${name}`);
        console.error("SQL:", stmt.sourceSQL);
        console.error("Parameters:", params);
        throw error;
    }
}
