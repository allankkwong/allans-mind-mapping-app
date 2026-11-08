import type { WorkItemNode } from "@/types/workItemNode.ts";
import { type GraphData } from "@/types/graphData.ts";
import { Command } from "./Command.ts";

export class AddNodeCommand implements Command {
    #node: WorkItemNode;

    constructor(node: WorkItemNode) {
        this.#node = node;
    }

    doIt(graph: GraphData): void {
        graph.nodes = [...graph.nodes, this.#node];
    }

    undo(graph: GraphData): void {
        graph.nodes = graph.nodes.filter((node) => node.id !== this.#node.id);
    }
}
