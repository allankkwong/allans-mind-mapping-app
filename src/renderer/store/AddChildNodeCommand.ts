import { XYPosition, InternalNode, MarkerType, Edge } from "@xyflow/react";
import { v7 as uuidv7 } from "uuid";

import { WorkItemNode, WorkItemNodeData, createWorkItemNode, createNewDataObj } from "@/types/workItemNode.ts";
import { CurrentStatus } from "@/types/currentStatus.ts";
import { PlanningAppState } from "./store.ts";
import { Command } from "./Command.ts";
import { Direction } from "@/types/direction.ts";
import { createWorkItemEdge } from "@/types/WorkItemEdge.ts";

export class AddChildNodeCommand implements Command {
    // #childNodeId: string;
    // #direction: Direction;
    // #position;
    #newChildNode: WorkItemNode;
    #newEdge: Edge;

    /**
     *
     * @param parentNode
     * @param position
     * @param direction direction of the
     */
    constructor(parentNode: InternalNode, position: XYPosition) {
        // this.#newNode = {
        //     id: uuidv7(),
        //     type: "default",
        //     data: { label: "New Node", notes: "", currentStatus: CurrentStatus.UNRESOLVED },
        //     position,
        // };
        this.#newChildNode = createWorkItemNode(
            uuidv7(),
            createNewDataObj("New work item", "", CurrentStatus.UNRESOLVED),
            position,
        );

        this.#newEdge = createWorkItemEdge(uuidv7(), parentNode.id, this.#newChildNode.id);
    }

    doIt(state: PlanningAppState): void {
        state.nodes = [...state.nodes, this.#newChildNode];
        state.edges = [...state.edges, this.#newEdge];
    }

    undo(state: PlanningAppState): void {
        state.nodes = state.nodes.filter((node) => node.id !== this.#newChildNode.id);
        state.edges = state.edges.filter((edge) => edge.id !== this.#newEdge.id);
    }
}
