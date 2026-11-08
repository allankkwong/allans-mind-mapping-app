import { createNewDataObj, type WorkItemNode, type WorkItemNodeData } from "@/types/workItemNode.ts";
import { type GraphData } from "@/types/graphData.ts";
import { Command } from "./Command.ts";
import { CurrentStatus } from "@/types/currentStatus.ts";

export class UpdateNodeCommand implements Command {
    #node: WorkItemNode;
    #oldDataObj: WorkItemNodeData;
    #newDataObj: WorkItemNodeData;

    constructor(node: WorkItemNode, newLabel: string, newNotes: string, newCurrentStatus: CurrentStatus) {
        this.#node = node;
        this.#oldDataObj = node.data;
        this.#newDataObj = createNewDataObj(newLabel, newNotes, newCurrentStatus);
    }

    doIt(graph: GraphData): void {
        graph.nodes = graph.nodes.map((currentNode) => {
            if (currentNode.id === this.#node.id) {
                return { ...currentNode, data: this.#newDataObj };
            } else {
                return currentNode;
            }
        });
    }

    undo(graph: GraphData): void {
        graph.nodes = graph.nodes.map((currentNode) => {
            if (currentNode.id === this.#node.id) {
                return { ...currentNode, data: this.#oldDataObj };
            } else {
                return currentNode;
            }
        });
    }
}
