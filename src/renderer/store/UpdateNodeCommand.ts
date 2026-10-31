import type { WorkItemNode, WorkItemNodeData } from "@/types/workItemNode.ts";
import { PlanningAppState } from "./store.ts";
import { Command } from "./Command.ts";
import { CurrentStatus } from "@/types/currentStatus.ts";

export class UpdateNodeCommand implements Command {
    #node: WorkItemNode;
    #oldDataObj: WorkItemNodeData;
    #newDataObj: WorkItemNodeData;

    constructor(node: WorkItemNode, newLabel: string, newNotes: string, newCurrentStatus: CurrentStatus) {
        this.#node = node;
        this.#oldDataObj = node.data;
        this.#newDataObj = {
            label: newLabel,
            notes: newNotes,
            currentStatus: newCurrentStatus,
        };
    }

    doIt(state: PlanningAppState): void {
        for (const currentNode of state.nodes) {
            if (currentNode.id === this.#node.id) {
                currentNode.data = this.#newDataObj;
            }
        }
        state.nodes = state.nodes.map((currentNode) => {
            if (currentNode.id === this.#node.id) {
                return { ...currentNode, data: this.#newDataObj };
            } else {
                return currentNode;
            }
        });
    }

    undo(state: PlanningAppState): void {
        state.nodes = state.nodes.map((currentNode) => {
            if (currentNode.id === this.#node.id) {
                return { ...currentNode, data: this.#oldDataObj };
            } else {
                return currentNode;
            }
        });
    }
}
