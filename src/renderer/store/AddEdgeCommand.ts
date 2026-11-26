import { v7 as uuidv7 } from "uuid";

import { createWorkItemEdge, type WorkItemEdge } from "@/types/workItemEdge.ts";
import { Command } from "./Command.ts";
import { type PlanningAppState } from "@/renderer/store/planningAppStore.ts";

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
        const newEdge: WorkItemEdge = createWorkItemEdge(this.#id, this.#source, this.#target);
        state.edges = [...state.edges, newEdge];
    }

    undo(state: PlanningAppState): void {
        state.edges = state.edges.filter((edge) => edge.id !== this.#id);
    }
}
