import { CurrentStatus } from "@/types/currentStatus.ts";
import type { WorkItemNode } from "@/types/workItemNode.ts";
import {
    addAdjacentNodesToDataObj,
    setAllAncestorsToUnresolved,
    setAncestorsToResolved,
} from "@/renderer/utils/addAdjacentNodesToDataObj";
import { isLeafNode } from "./isLeafNode.ts";
import { type WorkItemEdge } from "@/types/workItemEdge.ts";

export function setWorkItemCurrentStatus(
    clickedNode: WorkItemNode,
    newState: CurrentStatus,
    nodes: WorkItemNode[],
    edges: WorkItemEdge[],
): void {
    if (!isLeafNode(edges, clickedNode.id)) {
        console.error("Error: Can only call setWorkItemCurrentStatus if current node is a leaf node. ");
        return;
    }

    // Creates a graph data structure by adding children array and parents array to each node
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
