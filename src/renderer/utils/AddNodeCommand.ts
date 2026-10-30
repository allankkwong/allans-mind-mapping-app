import type { WorkItemNode } from "@/types/workItemNode.ts";
import { PlanningAppState } from "../store.ts";
import { Command } from "./Command.ts";

export class AddNodeCommand implements Command {
    constructor(private node: WorkItemNode) {}

    doIt(state: PlanningAppState): void {
        state.nodes.push(this.node);
    }

    undo(state: PlanningAppState): void {
        // // delete node
        // let isFound = false;
        // for (let i = 0; i < state.nodes.length - 1; i++) {
        // while (i < state.nodes.length - 1) {
        //     const currentNode = state.nodes[i];
        //     if (currentNode.id === this.node.id) {
        //         isFound = true;
        //     }

        //     if (isFound) {
        //         state.nodes[i] = state.nodes[i + 1];
        //     }
        // }
        // state.nodes.length = state.nodes.length - 1;

        // delete edge
        state.nodes = state.nodes.filter((node) => node.id !== this.node.id);
        // Also delete edges that are connected to the deleted node
        // state.edges = state.edges.filter((edge) => edge.source !== this.node.id || edge.target !== this.node.id);
        // return {
        //     ...state,
        //     nodes: state.nodes.filter((node) => node.id !== this.node.id),
        // };
    }
}
