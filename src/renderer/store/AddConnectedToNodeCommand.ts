import { XYPosition, InternalNode } from "@xyflow/react";
import { v7 as uuidv7 } from "uuid";

import { type WorkItemNode, createWorkItemNode, createNewDataObj } from "@/types/workItemNode.ts";
import { CurrentStatus } from "@/types/currentStatus.ts";
import { type PlanningAppState } from "@/renderer/store/planningAppStore.ts";
import { Command } from "./Command.ts";
import { createWorkItemEdge, type WorkItemEdge } from "@/types/workItemEdge.ts";
import { configureGraphElements } from "@/renderer/utils/configureGraphElements.ts";

export class AddConnectedToNodeCommand implements Command {
    #newConnectedToNode: WorkItemNode;
    #newEdge: WorkItemEdge;
    #connectedFromNode: InternalNode | WorkItemNode;
    #isCreatedByMouseClick: boolean;
    #oldNodes: WorkItemNode[];

    constructor(
        connectedFromNode: InternalNode | WorkItemNode,
        position: XYPosition,
        isFromTargetHandle: boolean,
        trimmedNodeLabel: string,
        isCreatedByMouseClick: boolean,
        oldNodes: WorkItemNode[],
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
        this.#isCreatedByMouseClick = isCreatedByMouseClick;
        this.#oldNodes = oldNodes;
    }

    doIt(state: PlanningAppState): void {
        const newNodes: WorkItemNode[] = state.nodes.map((node) => ({
            ...node,
            selected: false,
        }));
        newNodes.push(this.#newConnectedToNode);

        const newEdges = [...state.edges, this.#newEdge];
        state.nodes = configureGraphElements(
            newNodes,
            newEdges,
            state.settings.direction,
            !this.#isCreatedByMouseClick,
        );
        state.edges = newEdges;
    }

    undo(state: PlanningAppState): void {
        // const newNodes: WorkItemNode[] = [];
        // for (const node of newNodes) {
        //     if (node.id === this.#connectedFromNode.id) {
        //         node.selected = true;
        //     }
        //     if (node.id !== this.#newConnectedToNode.id) {
        //         newNodes.push(node);
        //     }
        // }
        state.nodes = this.#oldNodes;

        state.edges = state.edges.filter((edge) => edge.id !== this.#newEdge.id);
    }
}
