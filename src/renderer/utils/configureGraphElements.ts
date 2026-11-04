import { type Edge, Position } from "@xyflow/react";
import dagre from "@dagrejs/dagre";

import { WorkItemNode } from "@/types/workItemNode.ts";
import { Direction } from "@/types/direction.ts";
import { CurrentStatus } from "@/types/currentStatus.ts";
import { NODE_WIDTH, NODE_HEIGHT } from "@/renderer/utils/nodeSize.ts";
import { dagreGraph } from "../Flow.tsx";

/**
 * 1. Calculates the position of each node and edge according to dagre layout algorithm
 * 2. Set the background color of each node dynamically according to its currentState
 * @param nodes a list of nodes (without positions)
 * @param edges a list of edges (without target position and source position)
 * @param direction direction of the graph
 * @returns an object which has a list of nodes and edges with their respective positions
 */
export function configureGraphElements(nodes: WorkItemNode[], edges: Edge[], direction: Direction) {
    // TODO:
    // Store direction somewhere in state so that everytime I call configureGraphElements,
    // I can dynamically retrieve the user's decision from that state
    // -    Store state in URL (learn Tanstack Query)

    // 1. Calculates the position of each node and edge according to dagre layout algorithm
    const isHorizontal: boolean = direction === Direction.RL;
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
            targetPosition: isHorizontal ? "right" : "bottom",
            sourcePosition: isHorizontal ? "left" : "top",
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
}

/**
 * If isApplyColor is true, set nodes' color according to its currentStatus if isApplyColor is true.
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
            // newNode = new WorkItemNode(node.id, node.data, node.getDirection(), undefined, "default");
        }
        return newNode;
    });
    return newNodes;
}
