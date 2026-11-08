import { type GraphData } from "@/types/graphData.ts";

export interface Command {
    doIt: (graph: GraphData) => void;
    undo: (graph: GraphData) => void;
}
