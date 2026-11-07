import { type Edge, Position } from "@xyflow/react";
import dagre from "@dagrejs/dagre";

import { WorkItemNode } from "@/types/workItemNode.ts";
import { Direction } from "@/types/direction.ts";
import { CurrentStatus } from "@/types/currentStatus.ts";
import { NODE_WIDTH, NODE_HEIGHT } from "@/renderer/utils/nodeSize.ts";
import { dagreGraph } from "../Flow.tsx";

/**
 * 1. Set targetPosition and sourcePosition of the nodes' handles according to the current direction.
 * if direction === Direction.RL:
 *  targetPosition = right of the node
 *  sourcePosition = left of the node
 * otherwise:
 *  targetPosition = bottom of the node
 *  sourcePosition = top of the node
 * 2. if isApplyLayout === true: Calculates the position of each node and edge according to the dagre layout algorithm
 * @param nodes a list of nodes
 * @param edges a list of edges
 * @param direction the current direction set by the user
 * @param isApplyLayout determines whether we want to reset the positions of the nodes and edge according to the dagre layout algorithm
 * @returns an object which has a list of nodes and edges with their respective positions
 */
export function configureGraphElements(
    nodes: WorkItemNode[],
    edges: Edge[],
    direction: Direction,
    isApplyLayout: boolean,
) {
    // TODO: when re-positioning elements, make them follow the initial left to right ordering

    const isHorizontal: boolean = direction === Direction.LR;

    if (isApplyLayout) {
        // Calculates the position of each node and edge according to dagre layout algorithm
        dagreGraph.setGraph({ rankdir: direction });

        nodes.forEach((node: WorkItemNode) => {
            dagreGraph.setNode(node.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
        });

        edges.forEach((edge: Edge) => {
            dagreGraph.setEdge(edge.source, edge.target);
        });

        dagre.layout(dagreGraph);

        const newNodes: WorkItemNode[] = nodes.map((node: WorkItemNode) => {
            const nodeWithPosition = dagreGraph.node(node.id);
            const newNode = {
                ...node,
                targetPosition: isHorizontal ? Position.Left : Position.Top,
                sourcePosition: isHorizontal ? Position.Right : Position.Bottom,
                // We are shifting the dagre node position (anchor=center center) to the top left
                // so it matches the React Flow node anchor point (top left).
                position: {
                    x: nodeWithPosition.x - NODE_WIDTH / 2,
                    y: nodeWithPosition.y - NODE_HEIGHT / 2,
                },
            };
            return newNode;
        });

        return { nodes: newNodes, edges: edges };
    } else {
        const newNodes: WorkItemNode[] = nodes.map((node: WorkItemNode) => {
            return {
                ...node,
                targetPosition: isHorizontal ? Position.Left : Position.Top,
                sourcePosition: isHorizontal ? Position.Right : Position.Bottom,
            };
        });

        return { nodes: newNodes, edges: edges };
    }
}

/**
 * If isApplyColor is true, set nodes' color according to its currentStatus.
 * Otherwise, set the nodes' background color to the default color.
 * @param nodes a list of nodes
 * @param isApplyColor A boolean which determines whether the user wants to colorize the nodes' background color
 * @returns A list of new nodes with updated background color
 */
export function setNodesBackgroundColor(nodes: WorkItemNode[], isApplyColor: boolean): WorkItemNode[] {
    const newNodes: WorkItemNode[] = nodes.map((node: WorkItemNode) => {
        let newNode;
        if (isApplyColor) {
            // Set the background color of each node dynamically according to its currentStatus
            // update new color based on node.data.currentStatus
            newNode = {
                ...node,
                style: {
                    color: "black",
                    backgroundColor: "#f59e0b",
                },
            };
            switch (newNode.data.currentStatus) {
                case CurrentStatus.UNRESOLVED:
                    newNode.style.backgroundColor = "#f59e0b";
                    break;
                case CurrentStatus.RESOLVED:
                    newNode.style.backgroundColor = "#10b981";
                    break;
                case CurrentStatus.LATER:
                    newNode.style.backgroundColor = "red";
                    break;
            }
        } else {
            newNode = { ...node };
            delete newNode.style;
        }
        return newNode;
    });
    return newNodes;
}
