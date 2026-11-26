import { type WorkItemNode } from "@/types/workItemNode.ts";
import { type PlanningAppState } from "@/renderer/store/planningAppStore.ts";
import { Command } from "./Command.ts";

export class AddNodeCommand implements Command {
    #newNode: WorkItemNode;
    #previouslySelectedNodesId: Set<string>;

    constructor(newNode: WorkItemNode, previouslySelectedNodesId: Set<string>) {
        this.#newNode = newNode;
        this.#previouslySelectedNodesId = previouslySelectedNodesId;
    }

    doIt(state: PlanningAppState): void {
        const newNodes: WorkItemNode[] = state.nodes.map((node) => ({
            ...node,
            selected: false,
        }));
        newNodes.push(this.#newNode);
        state.nodes = newNodes;
    }

    undo(state: PlanningAppState): void {
        const nodesBeforeCreateTempNode: WorkItemNode[] = [];
        for (const node of state.nodes) {
            if (this.#previouslySelectedNodesId.has(node.id)) {
                node.selected = true;
            }
            if (node.id !== this.#newNode.id) {
                nodesBeforeCreateTempNode.push(node);
            }
        }

        state.nodes = nodesBeforeCreateTempNode;
    }
}
