import { Edge } from "@xyflow/react";

import type { WorkItemNode } from "@/types/workItemNode.ts";
import { type GraphData } from "@/types/graphData.ts";
import { Command } from "./Command.ts";

export class DeleteNodeCommand implements Command {
    #deletedNode: WorkItemNode | null = null;
    #deletedEdges: Edge[] = [];
    #nodeId: string;

    constructor(nodeId: string) {
        this.#nodeId = nodeId;
    }

    doIt(graph: GraphData): void {
        const remainingNodes: WorkItemNode[] = [];
        for (const node of graph.nodes) {
            if (node.id === this.#nodeId) {
                this.#deletedNode = node;
            } else {
                remainingNodes.push(node);
            }
        }
        graph.nodes = remainingNodes;

        const remainingEdges: Edge[] = [];
        for (const edge of graph.edges) {
            if (edge.source === this.#nodeId || edge.target === this.#nodeId) {
                this.#deletedEdges.push(edge);
            } else {
                remainingEdges.push(edge);
            }
        }
        graph.edges = remainingEdges;
    }

    undo(graph: GraphData): void {
        graph.nodes = graph.nodes.concat(this.#deletedNode!);
        graph.edges = graph.edges.concat(this.#deletedEdges);
    }
}
