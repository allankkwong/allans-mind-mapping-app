import { Edge } from "@xyflow/react";

/**
 * Checks whether a node specified by its ID is a leaf node
 * @param edges the list of all edges in the graph
 * @param id the node's ID
 * @returns true if the node is a leaf node; false otherwise
 */
export function isLeafNode(edges: Edge[], id: string): boolean {
    // If arr.find cannot find an element in edges that satisfies the condition, then it returns undefined
    const answer = edges.find((edge) => edge.source === id);
    return answer === undefined;
}
