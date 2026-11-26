import { usePlanningAppStore } from "@/renderer/store/planningAppStore";
import { addAdjacentNodesToDataObj } from "@/renderer/utils/addAdjacentNodesToDataObj.ts";
import { Key } from "@/types/key";
import { type WorkItemNode } from "@/types/workItemNode.ts";

type VerticalArrowDirection = Extract<Key, Key.ArrowUp | Key.ArrowDown>;

export function getUpdatedNodesAfterArrowKeyPressUpDown(
    cb: (arr: WorkItemNode[], fn: (element: WorkItemNode) => number) => WorkItemNode,
    verticalArrowDirection: VerticalArrowDirection,
): WorkItemNode[] | null {
    const currentNodes = usePlanningAppStore.getState().nodes;
    const currentEdges = usePlanningAppStore.getState().edges;

    // get the currently selected node
    const selectedNodes = currentNodes.filter((node) => node.selected);
    if (selectedNodes.length !== 1) {
        return null;
    }

    const currentSelectedNode = currentNodes.find((node) => node.selected);
    if (currentSelectedNode === undefined) {
        throw new Error("Cannot find selectedNode");
    }

    // get neighbor nodes (parents or children)
    addAdjacentNodesToDataObj(currentNodes, currentEdges); // add parents and children arrays to each node's data object
    let neighborNodes: WorkItemNode[];
    if (verticalArrowDirection === Key.ArrowUp) {
        neighborNodes = currentSelectedNode.data.parents;
    } else {
        neighborNodes = currentSelectedNode.data.children;
    }

    if (neighborNodes.length === 0) {
        return null;
    }

    // calculate the maximum/minimum/median of the neighbors
    const neighborToSelect = cb(neighborNodes, (neighbor) => neighbor.position.x);

    // update the selected node
    neighborToSelect.selected = true;
    currentSelectedNode.selected = false;

    return structuredClone(currentNodes);
}

type HorizontalArrowDirection = Extract<Key, Key.ArrowLeft | Key.ArrowRight>;

export function getUpdatedNodesAfterArrowKeyPressLeftRight(horizontalArrowDirection: HorizontalArrowDirection) {
    const currentNodes = usePlanningAppStore.getState().nodes;
    const currentEdges = usePlanningAppStore.getState().edges;

    // get the currently selected node
    const selectedNodes = currentNodes.filter((node) => node.selected);
    if (selectedNodes.length !== 1) {
        return null;
    }

    const currentSelectedNode = currentNodes.find((node) => node.selected);
    if (currentSelectedNode === undefined) {
        throw new Error("Cannot find selectedNode");
    }

    // calculate the median of the parents
    // get neighbor nodes (parents or children)
    addAdjacentNodesToDataObj(currentNodes, currentEdges); // add parents and children arrays to each node's data object

    const siblingsSet = new Set<WorkItemNode>();
    const visitedNodesSet = new Set<WorkItemNode>();

    type nodeObj = {
        node: WorkItemNode;
        level: number;
    };
    function dfsHelper(currentNode: nodeObj) {
        visitedNodesSet.add(currentNode.node);
        // Visit operation for currentNode
        if (currentNode.level === 0) {
            siblingsSet.add(currentNode.node);
        }

        const neighbors = [];
        for (const parent of currentNode.node.data.parents) {
            neighbors.push({
                node: parent,
                level: currentNode.level - 1,
            });
        }

        for (const child of currentNode.node.data.children) {
            neighbors.push({
                node: child,
                level: currentNode.level + 1,
            });
        }

        for (const neighbor of neighbors) {
            if (!visitedNodesSet.has(neighbor.node)) {
                dfsHelper(neighbor);
            }
        }
    }
    dfsHelper({
        node: currentSelectedNode,
        level: 0,
    });

    const sortedSiblings: WorkItemNode[] = Array.from(siblingsSet).toSorted((a, b) => a.position.x - b.position.x);

    let siblingToSelect: WorkItemNode | null = null;

    if (horizontalArrowDirection === Key.ArrowLeft) {
        if (currentSelectedNode.id === sortedSiblings[0].id) {
            // if the current selected node is at the leftmost among all siblings, then do nothing
            return null;
        }

        // otherwise, select the sibling one position left of the currently selected node
        for (let i = 1; i < sortedSiblings.length; i++) {
            if (sortedSiblings[i].id === currentSelectedNode.id) {
                siblingToSelect = sortedSiblings[i - 1];
                break;
            }
        }
    } else {
        if (currentSelectedNode.id === sortedSiblings[sortedSiblings.length - 1].id) {
            // if the current selected node is at the rightmost among all siblings, then do nothing
            return null;
        }

        // otherwise, select the sibling one position right of the currently selected node
        for (let i = 0; i < sortedSiblings.length - 1; i++) {
            if (sortedSiblings[i].id === currentSelectedNode.id) {
                siblingToSelect = sortedSiblings[i + 1];
                break;
            }
        }
    }

    if (siblingToSelect === null) {
        return null;
    }

    siblingToSelect.selected = true;
    currentSelectedNode.selected = false;

    return structuredClone(currentNodes);
}
