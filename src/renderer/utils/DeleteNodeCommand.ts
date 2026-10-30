import { Edge } from "@xyflow/react";

import type { WorkItemNode } from "@/types/workItemNode.ts";
import { PlanningAppState } from "../store.ts";
import { Command } from "./Command.ts";

export class DeleteNodeCommand implements Command {
    private deletedNode: WorkItemNode;
    private deletedEdges: Edge[];

    constructor(
        state: PlanningAppState,
        private nodeId: string,
    ) {
        this.deletedNode = state.nodes.find((node) => node.id === nodeId)!;

        this.deletedEdges = state.edges.filter((edge) => edge.source === nodeId || edge.target === nodeId);
    }

    doIt(state: PlanningAppState): void {
        state.nodes = state.nodes.filter((node) => node.id !== this.nodeId);
        state.edges = state.edges.filter((edge) => edge.source !== this.nodeId && edge.target !== this.nodeId);
    }

    undo(state: PlanningAppState): void {
        state.nodes.push(this.deletedNode);
        state.edges.push(...this.deletedEdges);
    }
}
