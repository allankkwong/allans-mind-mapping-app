import { Edge, XYPosition, InternalNode, MarkerType } from "@xyflow/react";
import { PlanningAppState } from "./store.ts";
import { Command } from "./Command.ts";
import { v7 as uuidv7 } from "uuid";

import type { WorkItemNode } from "@/types/workItemNode.ts";
import { CurrentStatus } from "@/types/currentStatus.ts";

export class AddChildNodeCommand implements Command {
    #newNode: WorkItemNode;
    #newEdge: Edge;

    constructor(parentNode: InternalNode, position: XYPosition) {
        this.#newNode = {
            id: uuidv7(),
            type: "default",
            data: { label: "New Node", notes: "", currentStatus: CurrentStatus.UNRESOLVED },
            position,
        };

        this.#newEdge = {
            id: uuidv7(),
            source: parentNode.id,
            target: this.#newNode.id,
            markerEnd: {
                type: MarkerType.ArrowClosed,
                color: "#555",
                width: 20,
                height: 20,
            },
        };
    }

    doIt(state: PlanningAppState): void {
        state.nodes = [...state.nodes, this.#newNode];
        state.edges = [...state.edges, this.#newEdge];
    }

    undo(state: PlanningAppState): void {
        state.nodes = state.nodes.filter((node) => node.id !== this.#newNode.id);
        state.edges = state.edges.filter((edge) => edge.id !== this.#newEdge.id);
    }
}
