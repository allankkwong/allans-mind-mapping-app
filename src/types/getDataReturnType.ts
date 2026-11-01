import { type Edge } from "@xyflow/react";
import type { WorkItemNode } from "@/types/workItemNode";

export type GetDataReturnType = {
    nodes: WorkItemNode[];
    edges: Edge[];
    settings: Record<string, any>;
};
