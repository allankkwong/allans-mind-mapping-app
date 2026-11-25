import { type WorkItemNode } from "@/types/workItemNode.ts";
import { Command } from "@/renderer/store/Command.ts";
import { type WorkItemEdge } from "./workItemEdge";

export type GraphData = {
    nodes: WorkItemNode[];
    edges: WorkItemEdge[];
    undoStack: Command[];
    redoStack: Command[];
};
