import type { WorkItemNode } from "@/types/workItemNode.ts";
import { Edge } from "@xyflow/react";

import { CurrentStatus } from "@/types/currentStatus";
import { Queue } from "@/renderer/utils/queue";

/**
 * Creates a graph data structure by adding children array and parents array to each node
 * This function creates a new array of nodes. Does not mutate the input nodes argument
 * @param nodes a list of nodes
 * @param edges a list of edges
 * @returns A new array of nodes with children array and parents array added to each node
 */
export function addAdjacentNodesToDataObj(nodes: WorkItemNode[], edges: Edge[]): WorkItemNode[] {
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
    console.log("adjacencyList:", adjacencyList);

    return nodes;
}

/**
 * This function can only be called when the user set a node's current state to UNRESOLVED or LATER
 * 1. Set the node the user manually set to UNRESOLVED / LATER, depending on the user's decision
 * 2. Set all of its ancestors to UNRESOLVED
 *
 * @param node the node which the user manually set to RESOLVED
 */
export function setAllAncestorsToUnresolved(node: WorkItemNode, clickedNodeNewCurrentState: CurrentStatus): void {
    const visitedNodesSet = new Set<WorkItemNode>();

    function dfsHelper(currentNode: WorkItemNode) {
        visitedNodesSet.add(currentNode);
        // Visit operation for currentNode
        // Set itself to UNRESOLVED

        // Note: For the case where the user manually set the node to LATER, I still need to set it to UNRESOLVED first
        // so that the recursion works.
        currentNode.data.currentStatus = CurrentStatus.UNRESOLVED;

        for (const parent of currentNode.data.parents) {
            if (!visitedNodesSet.has(parent)) {
                dfsHelper(parent);
            }
        }
    }
    dfsHelper(node);

    if (clickedNodeNewCurrentState === CurrentStatus.LATER) {
        // After the recursion is over, if the user manually set the node to LATER,
        // I need to manually set it back to LATER
        node.data.currentStatus = CurrentStatus.LATER;
    }
}

/**
 * This function can only be called when the user set a node's current state to RESOLVED
 * 1. Set the node the user manually set to RESOLVED
 * 2. For all of its ancestors, only automatically set to RESOLVED if all of its children have already been RESOLVED
 * @param node the node which the user manually set to RESOLVED
 */
export function setAncestorsToResolved(node: WorkItemNode): void {
    function isAllChildrenResolved(n: WorkItemNode): boolean {
        return n.data.children.every((child: WorkItemNode) => child.data.currentStatus === CurrentStatus.RESOLVED);
    }

    const queue = new Queue<WorkItemNode>();
    queue.enqueue(node);

    const visitedNodesSet = new Set<WorkItemNode>();
    visitedNodesSet.add(node);

    while (!queue.isEmpty()) {
        const firstItem = queue.dequeue();

        // Visit operation on first item in queue
        // Set its current state to RESOLVED
        firstItem.data.currentStatus = CurrentStatus.RESOLVED;

        for (const parent of node.data.parents) {
            if (!visitedNodesSet.has(parent) && isAllChildrenResolved(parent)) {
                // if:
                //    1. the current parent node has not been visited yet, AND
                //    2. all children of this parent node have a currentState of RESOLVED,
                // then:
                //    we add it to the queue to set it's current state to RESOLVED
                queue.enqueue(parent);
                visitedNodesSet.add(parent);
            }
        }
    }
}
/**
 * 
nodes [
  {
    id: '1',
    data: { label: 'lose weight', currentState: 'UNRESOLVED' },
    position: { x: 0, y: 0 }
  },
  {
    id: '2',
    data: { label: 'exercise', currentState: 'RESOLVED' },
    position: { x: 0, y: 0 }
  },
  {
    id: '3',
    data: { label: 'on diet', currentState: 'LATER' },
    position: { x: 0, y: 0 }
  }
] */

/**
edges [
  {
    id: '1',
    source: '1',
    target: '2',
    type: 'default',
  },
  {
    id: '2',
    source: '1',
    target: '3',
    type: 'default',
  }
]
 */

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
        console.log("queue (begin loop):", queue);
        console.log("nodes (begin loop):", nodes);

        const firstItem = queue.dequeue();
        console.log("queue (dequeued first item):", queue);
        console.log("nodes (dequeued first item):", nodes);

        // Visit operation on first item in queue
        console.log("!markAsHidden:", !markAsHidden);
        firstItem.hidden = !markAsHidden;
        console.log("firstItem.hidden:", firstItem.hidden);
        for (const child of firstItem.data.children) {
            if (!visitedNodesSet.has(child)) {
                queue.enqueue(child);
                visitedNodesSet.add(child);
            }
        }
        console.log("queue (end of loop):", queue);
        console.log("nodes (end of loop):", nodes);
    }
    return nodes;
}
