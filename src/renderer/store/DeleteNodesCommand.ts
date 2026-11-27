import { type WorkItemNode } from "@/types/workItemNode.ts";
import { type PlanningAppState } from "@/renderer/store/planningAppStore.ts";
import { Command } from "./Command.ts";
import { type WorkItemEdge } from "@/types/workItemEdge.ts";

export class DeleteNodesCommand implements Command {
    #deletedNodes: WorkItemNode[] = []; // for use during undo
    #deletedEdges: WorkItemEdge[] = []; // for use during undo
    #nodeIds: Set<string>;
    #edgeIds: Set<string>;

    constructor(nodeIds: Set<string>, edgeIds: Set<string>) {
        this.#nodeIds = nodeIds;
        this.#edgeIds = edgeIds;
    }

    doIt(state: PlanningAppState): void {
        // Delete nodes
        const nodesMap = new Map<string, WorkItemNode>();
        for (const node of state.nodes) {
            nodesMap.set(node.id, node);
        }
        for (const nodeId of this.#nodeIds) {
            const nodeToDelete = nodesMap.get(nodeId);
            if (nodeToDelete === undefined) {
                throw new Error("ERROR in doIt() in DeleteNodesCommand.ts: nodeToDelete === undefined");
            }
            this.#deletedNodes.push(nodeToDelete); // store in this.#deletedNodes for use during undo
            nodesMap.delete(nodeId);
        }
        state.nodes = Array.from(nodesMap.values());

        // Delete selected edges
        const edgesMap = new Map<string, WorkItemEdge>();
        for (const edge of state.edges) {
            edgesMap.set(edge.id, edge);
        }
        for (const edgeId of this.#edgeIds) {
            const edgeToDelete = edgesMap.get(edgeId);
            if (edgeToDelete === undefined) {
                throw new Error("ERROR in doIt() in DeleteNodesCommand.ts: edgeToDelete === undefined");
            }
            this.#deletedEdges.push(edgeToDelete); // store in this.#deletedEdge for use during undo
            edgesMap.delete(edgeId);
        }

        // Delete edges that are connected to the deleted nodes
        for (const edge of state.edges) {
            if (this.#nodeIds.has(edge.source) || this.#nodeIds.has(edge.target)) {
                this.#deletedEdges.push(edge); // store in this.deletedEdge for use during undo
                edgesMap.delete(edge.id);
            }
        }

        state.edges = Array.from(edgesMap.values());
    }

    undo(state: PlanningAppState): void {
        state.nodes = state.nodes.concat(this.#deletedNodes);
        state.edges = state.edges.concat(this.#deletedEdges);
    }
}
