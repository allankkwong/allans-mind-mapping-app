import type { WorkItemNode } from "@/types/workItemNode";
import type { Edge } from "@xyflow/react";
import type { ItemsEdges } from "./db/db.ts";

const lastSavedState: ItemsEdges = {
    nodes: [],
    edges: [],
};

export function updateLastSavedState(newNodes: WorkItemNode[], newEdges: Edge[]): void {
    lastSavedState.nodes = newNodes;
    lastSavedState.edges = newEdges;

    console.log("nodes:", lastSavedState.nodes);
    console.log("edges:", lastSavedState.edges);
}
