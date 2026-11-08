import { sqlStatements } from "../db.ts";
import { GraphSchema, type Graph } from "@/types/schema.ts";

export async function getAllGraphTitles(): Promise<Graph[]> {
    // try {
    return sqlStatements.selectAllGraphsStmt.all().map((graph) => GraphSchema.parse(graph));
    // } catch (e) {
    //     console.error("ERROR: Error occured in getAllGraphTitles() while reading from graphs table.\n", e);
    // }
}
