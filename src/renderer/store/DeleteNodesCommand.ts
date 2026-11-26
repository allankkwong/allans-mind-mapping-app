import { type WorkItemNode } from "@/types/workItemNode.ts";
import { type PlanningAppState } from "@/renderer/store/planningAppStore.ts";
import { Command } from "./Command.ts";
import { type WorkItemEdge } from "@/types/workItemEdge.ts";

export class DeleteNodesCommand implements Command {
    #deletedNodes: WorkItemNode[] = [];
    #deletedEdges: WorkItemEdge[] = [];
    #nodeIds: Set<string>;

    constructor(nodeIds: Set<string>) {
        this.#nodeIds = nodeIds;
    }

    doIt(state: PlanningAppState): void {
        // Delete nodes
        const nodesMap = new Map<string, WorkItemNode>();
        for (const node of state.nodes) {
            nodesMap.set(node.id, node);
        }
        // perform deletion for each nodeIds
        for (const nodeId of this.#nodeIds) {
            this.#deletedNodes.push(nodesMap.get(nodeId)!); // store in this.deletedNodes for use during undo
            nodesMap.delete(nodeId);
        }
        state.nodes = Array.from(nodesMap.values());

        // Delete edges
        const edgesSet = new Set<WorkItemEdge>(state.edges);
        for (const edge of edgesSet) {
            if (this.#nodeIds.has(edge.source) || this.#nodeIds.has(edge.target)) {
                this.#deletedEdges.push(edge); // store in this.deletedEdge for use during undo
                edgesSet.delete(edge);
            }
        }
        state.edges = Array.from(edgesSet);
    }

    undo(state: PlanningAppState): void {
        state.nodes = state.nodes.concat(this.#deletedNodes);
        state.edges = state.edges.concat(this.#deletedEdges);
    }
}
