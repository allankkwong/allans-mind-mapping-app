import { MarkerType, Edge } from "@xyflow/react";
import { z } from "zod";

export enum EdgeType {
    default = "default",
    tempEdge = "tempEdge",
}

export type WorkItemEdgeData = {
    type: EdgeType;
};

export const WorkItemEdgeArraySchema = z.array(
    z.object({
        id: z.uuidv7(),
        source: z.uuidv7(),
        target: z.uuidv7(),
    }),
);

// TODO: Add Edge Labels
export type WorkItemEdge = Edge<WorkItemEdgeData>;

export function createWorkItemEdge(
    id: string,
    source: string,
    target: string,
    type: EdgeType = EdgeType.default,
): WorkItemEdge {
    return {
        id: id,
        source: source,
        target: target,
        markerStart: {
            type: MarkerType.ArrowClosed,
            color: "#555",
            width: 20,
            height: 20,
        },
        data: {
            type: type,
        },
    };
}
