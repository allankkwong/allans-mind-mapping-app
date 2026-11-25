import { type WorkItemNode } from "@/types/workItemNode.ts";
import { Queue } from "@/renderer/utils/queue";
import { type WorkItemEdge } from "@/types/workItemEdge";

/**
 * Creates a graph data structure by adding children array and parents array to each node
 * This function creates a new array of nodes. Does not mutate the input nodes argument
 * @param nodes a list of nodes
 * @param edges a list of edges
 * @returns A new array of nodes with children array and parents array added to each node
 */
export function addAdjacentNodesToDataObj(nodes: WorkItemNode[], edges: WorkItemEdge[]): WorkItemNode[] {
    const adjacencyList: Record<string, WorkItemNode> = {};
    // const newNodes = [...nodes];
    for (const node of nodes) {
        adjacencyList[node.id] = node;
        node.data.children = [];
        node.data.parents = [];
    }

    // Create children array for each node
    for (const edge of edges) {
        const sourceId = edge.source;
        const sourceNode = adjacencyList[sourceId];

        const targetId = edge.target;
        const targetNode = adjacencyList[targetId];
        sourceNode.data.children.push(targetNode);
    }

    // Create parents array for each node
    for (const edge of edges) {
        const targetId = edge.target;
        const targetNode = adjacencyList[targetId];

        const sourceId = edge.source;
        const sourceNode = adjacencyList[sourceId];

        targetNode.data.parents.push(sourceNode);
    }

    return nodes;
}

/**
 * Hide or unhide nodes
 * @param subTreeRootNode the node the user clicked on
 * @param nodes the list of all nodes in the graph
 * @param markAsHidden true if you want to hide nodes, false if you want to show hidden nodes
 */
export function showOwnSubtreeOnly(
    subTreeRootNode: WorkItemNode,
    nodes: WorkItemNode[],
    markAsHidden: boolean,
): WorkItemNode[] {
    // set all nodes to hidden
    for (const node of nodes) {
        node.hidden = markAsHidden;
    }

    if (markAsHidden) {
        const rootNode = nodes.find((node) => node.id === subTreeRootNode.id);
        if (rootNode === undefined) {
            throw new Error(`Cannot show subtree: node ${subTreeRootNode.id} was not found.`);
        }

        // BFS from root node: set the subtree of the root node back to unhidden, including the subtree's root node itself
        const queue = new Queue<WorkItemNode>();
        queue.enqueue(rootNode);

        const visitedNodesSet = new Set<WorkItemNode>();
        visitedNodesSet.add(rootNode);

        while (!queue.isEmpty()) {
            const firstItem = queue.dequeue();

            // Visit operation on first item in queue
            firstItem.hidden = !markAsHidden;
            for (const child of firstItem.data.children) {
                if (!visitedNodesSet.has(child)) {
                    queue.enqueue(child);
                    visitedNodesSet.add(child);
                }
            }
        }
    }

    return nodes;
}
