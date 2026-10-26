import { WorkItemNode } from "@/store";
import { Edge } from "@xyflow/react";

import { CurrentState } from "@/types/currentState.ts";

export function getGraph(nodes: WorkItemNode[], edges: Edge[]) {
    console.log("nodesParam:", JSON.stringify(nodes, null, 2));
    console.log("edgesParam:", JSON.stringify(edges, null, 2));
    const adjacencyList = {};
    for (const node of nodes) {
        adjacencyList[node.id] = node;
        node.data.children = [];
        node.data.parents = [];
    }
    console.log("adjacencyList_BEFORE:", adjacencyList);

    // Create children array for each node
    for (const edge of edges) {
        const sourceId = edge.source;
        const sourceNode = adjacencyList[sourceId];

        const targetId = edge.target;
        const targetNode = adjacencyList[targetId];
        sourceNode.data.children.push(targetNode);
    }
    console.log("adjacencyList_CHILDREN:", adjacencyList);

    // Create parents array for each node
    for (const edge of edges) {
        const targetId = edge.target;
        const targetNode = adjacencyList[targetId];

        const sourceId = edge.source;
        const sourceNode = adjacencyList[sourceId];

        targetNode.data.parents.push(sourceNode);
    }
    console.log("adjacencyList_PARENTS:", adjacencyList);

    return adjacencyList;
}

export function setAllAncestorsToUnresolved(node: WorkItemNode) {
    const visitedNodesSet = new Set<WorkItemNode>();

    function helper(currentNode: WorkItemNode) {
        console.log("currentNode:", currentNode);

        visitedNodesSet.add(currentNode);
        // Visit operation for currentNode
        currentNode.data.currentState = CurrentState.UNRESOLVED;

        for (const parent of currentNode.data.parents) {
            console.log("parent:", parent);

            if (!visitedNodesSet.has(parent)) {
                helper(parent);
            }
        }
    }
    helper(node);
    console.log(JSON.stringify(visitedNodesSet, null, 2));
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
    animated: true
  },
  {
    id: '2',
    source: '1',
    target: '3',
    type: 'default',
    animated: true
  }
]
 */
