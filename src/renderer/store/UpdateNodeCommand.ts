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
    }

    undo(state: PlanningAppState): void {
        for (const currentNode of state.nodes) {
            if (currentNode.id === this.#node.id) {
                currentNode.data = this.#oldDataObj;
            }
        }
    }
}
