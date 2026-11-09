import { type PlanningAppState } from "./store.ts";
import { type GraphData } from "@/types/graphData.ts";

export function getActiveGraphFromStore(state: PlanningAppState): GraphData {
    const activeGraphId = state.activeGraphId;
    if (activeGraphId === null) {
        throw new Error("ERROR in getActiveGraphFromStore(): None of the graphs in app are currently active.");
    }

    const graph = state.graphCache.get(activeGraphId);
    if (graph === undefined) {
        throw new Error(`ERROR: graphId ${activeGraphId} NOT FOUND in state.graphCache`);
    }
    return graph;
}
