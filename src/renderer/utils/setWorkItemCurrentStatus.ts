import { CurrentStatus } from "@/types/currentStatus.ts";
import type { WorkItemNode } from "@/types/workItemNode.ts";
import {
    addAdjacentNodesToDataObj,
    setAllAncestorsToUnresolved,
    setAncestorsToResolved,
} from "@/renderer/utils/addAdjacentNodesToDataObj";
import { Edge } from "@xyflow/react";

export function setWorkItemCurrentStatus(
    clickedNode: WorkItemNode,
    newState: CurrentStatus,
    nodes: WorkItemNode[],
    edges: Edge[],
): void {
    // 1. Creates a graph data structure by adding children array and parents array to each node
    addAdjacentNodesToDataObj(nodes, edges);

    switch (newState) {
        case CurrentStatus.UNRESOLVED || CurrentStatus.LATER: {
            setAllAncestorsToUnresolved(clickedNode, CurrentStatus.UNRESOLVED);
            break;
        }
        case CurrentStatus.RESOLVED: {
            setAncestorsToResolved(clickedNode);
            break;
        }
        case CurrentStatus.LATER: {
            /**
             * check if currentNode is a child node or not
             * set all of its ancestors to "unresolved"
             */
            setAllAncestorsToUnresolved(clickedNode, CurrentStatus.LATER);
            break;
        }
        default: {
            console.error("Invalid current status");
        }
    }
}
