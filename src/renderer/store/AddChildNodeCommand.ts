import { XYPosition, InternalNode, Edge } from "@xyflow/react";
import { v7 as uuidv7 } from "uuid";

import { WorkItemNode, createWorkItemNode, createNewDataObj } from "@/types/workItemNode.ts";
import { CurrentStatus } from "@/types/currentStatus.ts";
import { type PlanningAppState } from "@/renderer/store/store.ts";
import { Command } from "./Command.ts";
import { createWorkItemEdge } from "@/types/workItemEdge.ts";

export class AddConnectedToNodeCommand implements Command {
    #newConnectedToNode: WorkItemNode;
    #newEdge: Edge;

    /**
     *
     * @param connectedFromNode
     * @param position
     */
    constructor(connectedFromNode: InternalNode, position: XYPosition, isFromTargetHandle: boolean) {
        this.#newConnectedToNode = createWorkItemNode(
            uuidv7(),
            createNewDataObj("New work item", "", CurrentStatus.UNRESOLVED),
            position,
        );
        if (isFromTargetHandle) {
            this.#newEdge = createWorkItemEdge(uuidv7(), this.#newConnectedToNode.id, connectedFromNode.id);
        } else {
            this.#newEdge = createWorkItemEdge(uuidv7(), connectedFromNode.id, this.#newConnectedToNode.id);
        }
    }

    doIt(state: PlanningAppState): void {
        state.nodes = [...state.nodes, this.#newConnectedToNode];
        state.edges = [...state.edges, this.#newEdge];
    }

    undo(state: PlanningAppState): void {
        state.nodes = state.nodes.filter((node) => node.id !== this.#newConnectedToNode.id);
        state.edges = state.edges.filter((edge) => edge.id !== this.#newEdge.id);
    }
}
