import type { WorkItemNode } from "@/types/workItemNode.ts";
import { type Edge } from "@xyflow/react";
import { SettingsObj } from "./schema";

export type SavedDataPayload = {
    graphData: SavedGraphData[];
    newSettingsObj: SettingsObj;
};

export type SavedGraphData = {
    graphId: string;
    newGraphTitle: string;
    newNodes: WorkItemNode[];
    newEdges: Edge[];
};
