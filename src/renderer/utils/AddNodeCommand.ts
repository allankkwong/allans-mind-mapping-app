import type { WorkItemNode } from "@/types/workItemNode.ts";
import { PlanningAppState } from "../store.ts";
import { Command } from "./Command.ts";

export class AddNodeCommand implements Command {
    constructor(private node: WorkItemNode) {}

    execute(state: PlanningAppState): PlanningAppState {
        return {
            ...state,
            nodes: [...state.nodes, this.node],
        };
    }

    undo(state: PlanningAppState): PlanningAppState {
        return {
            ...state,
            nodes: state.nodes.filter((node) => node.id !== this.node.id),
        };
    }
}
