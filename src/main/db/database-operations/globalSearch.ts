import { sqlStatements } from "../db";
import { type MatchingNodeData, MatchingNodeDataSchema } from "@/types/schema.ts";

export async function globalSearch(keyword: string): Promise<MatchingNodeData[]> {
    // TODO: validate data from renderer process
    return sqlStatements.globalSearchStmt.all(keyword).map((item) => MatchingNodeDataSchema.parse(item));
}
