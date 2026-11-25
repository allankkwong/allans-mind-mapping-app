import { CurrentStatus } from "@/types/currentStatus.ts";
import { type WorkItemNode } from "@/types/workItemNode.ts";
import { isLeafNode } from "./isLeafNode.ts";
import { type WorkItemEdge } from "@/types/workItemEdge.ts";

export function setWorkItemCurrentStatus(nodes: WorkItemNode[], edges: WorkItemEdge[]) {
    const leafNodesUnresolved = nodes.filter(
        (node) => isLeafNode(edges, node.id) && node.data.currentStatus === CurrentStatus.UNRESOLVED,
    );

    // Handle UNRESOLVED leaf nodes first
    const visitedNodesSet = new Set<WorkItemNode>();

    function dfsHelper(currentNode: WorkItemNode) {
        visitedNodesSet.add(currentNode);

        // Visit operation for currentNode
        // Set itself to UNRESOLVED
        currentNode.data.currentStatus = CurrentStatus.UNRESOLVED;

        for (const parent of currentNode.data.parents) {
            if (!visitedNodesSet.has(parent)) {
                dfsHelper(parent);
            }
        }
    }

    for (const node of leafNodesUnresolved) {
        dfsHelper(node);
    }

    // Now handle RESOLVED leaf nodes
    for (const node of nodes) {
        if (!visitedNodesSet.has(node)) {
            node.data.currentStatus = CurrentStatus.RESOLVED;
        }
    }
}
