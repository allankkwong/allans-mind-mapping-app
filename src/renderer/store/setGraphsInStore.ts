import { type PlanningAppState } from "./planningAppStore.ts";
import { type GraphData } from "@/types/graphData.ts";

export function setGraphsInStore(state: PlanningAppState, graphData: GraphData) {
    const nextGraphCache = new Map<string, GraphData>(state.graphCache);
    if (state.activeGraphId === null) {
        throw new Error("ERROR in setGraphsInStore(): None of the graphs in app are currently active.");
    }

    nextGraphCache.set(state.activeGraphId, graphData);
}
