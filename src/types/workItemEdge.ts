import { MarkerType, Edge } from "@xyflow/react";

export enum EdgeType {
    default = "default",
    tempEdge = "tempEdge",
}

export type WorkItemEdgeData = {
    type: EdgeType;
};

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
