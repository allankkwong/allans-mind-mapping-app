import type { WorkItemNode } from "@/types/workItemNode.ts";
import { PlanningAppState } from "./store.ts";
import { Command } from "./Command.ts";
import { type Edge } from "@xyflow/react";
import { v7 as uuidv7 } from "uuid";

export class AddEdgeCommand implements Command {
    #id: string;
    #source: string;
    #target: string;

    constructor(sourceId: string, targetId: string) {
        this.#id = uuidv7();
        this.#source = sourceId;
        this.#target = targetId;
    }

    doIt(state: PlanningAppState): void {
        const newEdge: Edge = {
            id: this.#id,
            source: this.#source,
            target: this.#target,
            type: "default",
            animated: true,
        };

        state.edges = [...state.edges, newEdge];
    }

    undo(state: PlanningAppState): void {
        state.edges = state.edges.filter((edge) => edge.id !== this.#id);
    }
}
