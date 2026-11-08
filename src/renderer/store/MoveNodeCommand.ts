import { type XYPosition } from "@xyflow/react";

import { type GraphData } from "@/types/graphData.ts";
import { Command } from "./Command.ts";

export class MoveNodeCommand implements Command {
    #nodeId: string;
    #oldPosition: XYPosition;
    #newPosition: XYPosition;

    constructor(nodeId: string, oldPosition: XYPosition, newPosition: XYPosition) {
        this.#nodeId = nodeId;
        this.#oldPosition = oldPosition;
        this.#newPosition = newPosition;
    }

    doIt(graph: GraphData): void {
        graph.nodes = graph.nodes.map((node) => {
            if (node.id === this.#nodeId) {
                return { ...node, position: this.#newPosition };
            } else {
                return node;
            }
        });
    }

    undo(graph: GraphData): void {
        graph.nodes = graph.nodes.map((node) => {
            if (node.id === this.#nodeId) {
                return { ...node, position: this.#oldPosition };
            } else {
                return node;
            }
        });
    }
}
