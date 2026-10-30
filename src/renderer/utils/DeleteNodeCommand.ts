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

    execute(state: PlanningAppState): PlanningAppState {
        return {
            ...state,
            nodes: state.nodes.filter((node) => node.id !== this.nodeId),
            edges: state.edges.filter((edge) => edge.source !== this.nodeId && edge.target !== this.nodeId),
        };
    }

    undo(state: PlanningAppState): PlanningAppState {
        return {
            ...state,
            nodes: [...state.nodes, this.deletedNode],
            edges: [...state.edges, ...this.deletedEdges],
        };
    }
}
