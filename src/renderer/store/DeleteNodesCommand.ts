import { Edge } from "@xyflow/react";

import type { WorkItemNode } from "@/types/workItemNode.ts";
import { type GraphData } from "@/types/graphData.ts";
import { Command } from "./Command.ts";

export class DeleteNodesCommand implements Command {
    #deletedNodes: WorkItemNode[] = [];
    #deletedEdges: Edge[] = [];
    #nodeIds: Set<string>;

    constructor(nodeIds: Set<string>) {
        this.#nodeIds = nodeIds;
    }

    doIt(graph: GraphData): void {
        // Delete nodes
        const nodesMap = new Map<string, WorkItemNode>();
        for (const node of graph.nodes) {
            nodesMap.set(node.id, node);
        }
        // perform deletion for each nodeIds
        for (const nodeId of this.#nodeIds) {
            this.#deletedNodes.push(nodesMap.get(nodeId)!); // store in this.deletedNodes for use during undo
            nodesMap.delete(nodeId);
        }
        graph.nodes = Array.from(nodesMap.values());

        // Delete edges
        const edgesSet = new Set<Edge>(graph.edges);
        for (const edge of edgesSet) {
            if (this.#nodeIds.has(edge.source) || this.#nodeIds.has(edge.target)) {
                this.#deletedEdges.push(edge); // store in this.deletedEdge for use during undo
                edgesSet.delete(edge);
            }
        }
        graph.edges = Array.from(edgesSet);
    }

    undo(graph: GraphData): void {
        graph.nodes = graph.nodes.concat(this.#deletedNodes);
        graph.edges = graph.edges.concat(this.#deletedEdges);
    }
}
