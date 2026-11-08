import type { WorkItemNode } from "@/types/workItemNode.ts";
import { Edge } from "@xyflow/react";
import { Command } from "@/renderer/store/Command.ts";

export type GraphData = {
    nodes: WorkItemNode[];
    edges: Edge[];
    undoStack: Command[];
    redoStack: Command[];
};
