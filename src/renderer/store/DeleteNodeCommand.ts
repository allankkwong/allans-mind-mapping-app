import { Edge } from "@xyflow/react";

import type { WorkItemNode } from "@/types/workItemNode.ts";
import { type PlanningAppState } from "@/renderer/store/store.ts";
import { Command } from "./Command.ts";

export class DeleteNodeCommand implements Command {
    #deletedNode: WorkItemNode | null = null;
    #deletedEdges: Edge[] = [];
    #nodeId: string;

    constructor(nodeId: string) {
        this.#nodeId = nodeId;
    }

    doIt(state: PlanningAppState): void {
        const remainingNodes: WorkItemNode[] = [];
        for (const node of state.nodes) {
            if (node.id === this.#nodeId) {
                this.#deletedNode = node;
            } else {
                remainingNodes.push(node);
            }
        }
        state.nodes = remainingNodes;

        const remainingEdges: Edge[] = [];
        for (const edge of state.edges) {
            if (edge.source === this.#nodeId || edge.target === this.#nodeId) {
                this.#deletedEdges.push(edge);
            } else {
                remainingEdges.push(edge);
            }
        }
        state.edges = remainingEdges;
    }

    undo(state: PlanningAppState): void {
        state.nodes = state.nodes.concat(this.#deletedNode!);
        state.edges = state.edges.concat(this.#deletedEdges);
    }
}
