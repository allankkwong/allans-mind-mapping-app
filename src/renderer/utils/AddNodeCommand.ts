import type { WorkItemNode } from "@/types/workItemNode.ts";
import { PlanningAppState } from "../store.ts";
import { Command } from "./Command.ts";

export class AddNodeCommand implements Command {
    constructor(private node: WorkItemNode) {}

    doIt(state: PlanningAppState): void {
        state.nodes.push(this.node);
    }

    undo(state: PlanningAppState): void {
        state.nodes = state.nodes.filter((node) => node.id !== this.node.id);
    }
}
