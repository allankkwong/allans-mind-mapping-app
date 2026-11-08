import { type Edge } from "@xyflow/react";
import { v7 as uuidv7 } from "uuid";

import { createWorkItemEdge } from "@/types/workItemEdge.ts";
import { Command } from "./Command.ts";
import { type GraphData } from "@/types/graphData.ts";

export class AddEdgeCommand implements Command {
    #id: string;
    #source: string;
    #target: string;

    constructor(sourceId: string, targetId: string) {
        this.#id = uuidv7();
        this.#source = sourceId;
        this.#target = targetId;
    }

    doIt(graph: GraphData): void {
        const newEdge: Edge = createWorkItemEdge(this.#id, this.#source, this.#target);
        graph.edges = [...graph.edges, newEdge];
    }

    undo(graph: GraphData): void {
        graph.edges = graph.edges.filter((edge) => edge.id !== this.#id);
    }
}
