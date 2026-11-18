import { XYPosition, InternalNode } from "@xyflow/react";
import { v7 as uuidv7 } from "uuid";

import { WorkItemNode, createWorkItemNode, createNewDataObj } from "@/types/workItemNode.ts";
import { CurrentStatus } from "@/types/currentStatus.ts";
import { type PlanningAppState } from "@/renderer/store/store.ts";
import { Command } from "./Command.ts";
import { createWorkItemEdge, type WorkItemEdge } from "@/types/workItemEdge.ts";

export class AddConnectedToNodeCommand implements Command {
    #newConnectedToNode: WorkItemNode;
    #newEdge: WorkItemEdge;
    #connectedFromNode: InternalNode | WorkItemNode;

    constructor(
        connectedFromNode: InternalNode | WorkItemNode,
        position: XYPosition,
        isFromTargetHandle: boolean,
        trimmedNodeLabel: string,
    ) {
        this.#newConnectedToNode = createWorkItemNode(
            uuidv7(),
            createNewDataObj(trimmedNodeLabel, "", CurrentStatus.UNRESOLVED),
            position,
        );
        this.#newConnectedToNode.selected = true;

        if (isFromTargetHandle) {
            this.#newEdge = createWorkItemEdge(uuidv7(), this.#newConnectedToNode.id, connectedFromNode.id);
        } else {
            this.#newEdge = createWorkItemEdge(uuidv7(), connectedFromNode.id, this.#newConnectedToNode.id);
        }

        this.#connectedFromNode = connectedFromNode;
    }

    doIt(state: PlanningAppState): void {
        const newNodes: WorkItemNode[] = state.nodes.map((node) => ({
            ...node,
            selected: false,
        }));
        newNodes.push(this.#newConnectedToNode);
        state.nodes = newNodes;

        state.edges = [...state.edges, this.#newEdge];
    }

    undo(state: PlanningAppState): void {
        const newNodes: WorkItemNode[] = [];
        for (const node of newNodes) {
            if (node.id === this.#connectedFromNode.id) {
                node.selected = true;
            }
            if (node.id !== this.#newConnectedToNode.id) {
                newNodes.push(node);
            }
        }
        state.nodes = newNodes;

        state.edges = state.edges.filter((edge) => edge.id !== this.#newEdge.id);
    }
}
