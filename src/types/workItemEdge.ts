import { MarkerType, EdgeMarker, Edge } from "@xyflow/react";

export function createWorkItemEdge(id: string, source: string, target: string): Edge {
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
    };
}
