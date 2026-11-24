import type { WorkItemNode } from "@/types/workItemNode.ts";
import { SettingsObj } from "./schema";
import { WorkItemEdge } from "./workItemEdge";

export type SavedDataPayload = {
    savedGraphData: SavedGraphData[];
    newSettingsObj: SettingsObj;
};

export type SavedGraphData = {
    graphId: string;
    newGraphTitle: string;
    newNodes: WorkItemNode[];
    newEdges: WorkItemEdge[];
    isDeleted: boolean;
};
