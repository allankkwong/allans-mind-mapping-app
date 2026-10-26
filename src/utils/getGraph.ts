import { WorkItemNode } from "@/store";
import { Edge } from "@xyflow/react";

import { CurrentState } from "@/types/currentState.ts";

export function getGraph(nodes: WorkItemNode[], edges: Edge[]) {
    const adjacencyList = {};
    for (const node of nodes) {
        adjacencyList[node.id] = node;
        node.data.children = [];
        node.data.parents = [];
    }
    console.log("hashMap:", adjacencyList);

    // Create children array for each node
    for (const edge of edges) {
        const dataObj = adjacencyList[edge.source].data;
        dataObj.children.push(edge);
    }

    // Create parents array for each node
    for (const edge of edges) {
        const dataObj = adjacencyList[edge.target].data;
        dataObj.parents.push(edge);
    }
    console.log("adjacencyList:", adjacencyList);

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
    data: { label: 'lose weight', currentState: 'unresolved' },
    position: { x: 0, y: 0 }
  },
  {
    id: '2',
    data: { label: 'exercise', currentState: 'resolved' },
    position: { x: 0, y: 0 }
  },
  {
    id: '3',
    data: { label: 'on diet', currentState: 'unresolved' },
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
