import type { WorkItemNode } from "@/types/workItemNode.ts";
import { type PlanningAppState } from "@/renderer/store/store.ts";
import { Command } from "./Command.ts";

export class AddNodeCommand implements Command {
    #node: WorkItemNode;

    constructor(node: WorkItemNode) {
        this.#node = node;
    }

    doIt(state: PlanningAppState): void {
        state.nodes = [...state.nodes, this.#node];
    }

    undo(state: PlanningAppState): void {
        state.nodes = state.nodes.filter((node) => node.id !== this.#node.id);
    }
}
