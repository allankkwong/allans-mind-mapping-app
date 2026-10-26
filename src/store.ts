import {
    Edge,
    Node,
    EdgeChange,
    NodeChange,
    OnNodesChange,
    OnEdgesChange,
    applyNodeChanges,
    applyEdgeChanges,
    XYPosition,
    InternalNode,
} from "@xyflow/react";
import { create } from "zustand";

import { configureGraphElements } from "./Flow.tsx";
import { getGraph, setAllAncestorsToUnresolved } from "./utils/getGraph.ts";
import { CurrentState } from "@/types/currentState.ts";

export type WorkItemNodeData = {
    label: string;
    currentState: CurrentState;
    parents: WorkItemNode[];
    children: WorkItemNode[];
};

export type WorkItemNode = Node<WorkItemNodeData>;

export type PlanningAppState = {
    nodes: WorkItemNode[];
    edges: Edge[];
    updateLayout: (nodes: WorkItemNode[], edges: Edge[]) => void;
    setNodes: (nodes: WorkItemNode[]) => void;
    setEdges: (edges: Edge[]) => void;
    onNodesChange: OnNodesChange<WorkItemNode>;
    onEdgesChange: OnEdgesChange;
    setWorkItemCurrentState: (clickedNode: WorkItemNode, newState: CurrentState) => void;
    updateNodeLabel: (nodeId: string, label: string) => void;
    // addChildNode: (parentNode: InternalNode, position: XYPosition) => void;
};

// TODO: Learn what makes React component re-render
export const usePlanningAppStore = create<PlanningAppState>((set, get) => ({
    nodes: [],
    edges: [],
    setNodes: (nodes) => set({ nodes }),
    setEdges: (edges) => set({ edges }),
    updateLayout: (nodes: WorkItemNode[], edges: Edge[]) => {
        const { nodes: layoutedNodes, edges: layoutedEdges } = configureGraphElements(nodes, edges);
        get().setNodes([...layoutedNodes]);
        get().setEdges([...layoutedEdges]);
    },
    onNodesChange: (changes: NodeChange<WorkItemNode>[]) => {
        set({
            nodes: applyNodeChanges<WorkItemNode>(changes, get().nodes),
        });
    },
    onEdgesChange: (changes: EdgeChange[]) => {
        set({
            edges: applyEdgeChanges(changes, get().edges),
        });
    },
    setWorkItemCurrentState: (clickedNode: WorkItemNode, newState: CurrentState) => {
        // 1. Create graph

        switch (newState) {
            case CurrentState.UNRESOLVED: {
                /**
                 * set newState to "unresolved"
                 * set all of its ancestors to "unresolved"
                 */
                const graph = getGraph(get().nodes, get().edges);
                setAllAncestorsToUnresolved(clickedNode);
                get().updateLayout(get().nodes, get().edges);
                break;
            }
            case CurrentState.RESOLVED: {
                /**
                 * set newState to "resolved"
                 */
                clickedNode.data.currentState = CurrentState.RESOLVED;
                get().updateLayout(get().nodes, get().edges);
                break;
            }
            case CurrentState.LATER: {
                /**
                 * check if currentNode is a child node or not
                 * set all of its ancestors to "unresolved"
                 */
                const graph = getGraph(get().nodes, get().edges);
                setAllAncestorsToUnresolved(clickedNode);

                // For the node user clicked on: set it to "LATER"
                clickedNode.data.currentState = CurrentState.LATER;

                get().updateLayout(get().nodes, get().edges);
                break;
            }
            default: {
                console.error("Invalid currentState");
            }
        }
    },
    updateNodeLabel: (nodeId: string, label: string) => {
        set({
            nodes: get().nodes.map((node) => {
                if (node.id === nodeId) {
                    // it's important to create a new node here, to inform React Flow about the changes
                    return {
                        ...node,
                        data: { ...node.data, label },
                    };
                }

                return node;
            }),
        });
    },
    // addChildNode: (parentNode: InternalNode, position: XYPosition) => {
    //     const newNode: WorkItemNode = {
    //         id: nanoid(),
    //         type: "mindmap",
    //         data: { label: "New Node" },
    //         position,
    //         dragHandle: ".dragHandle",
    //         parentId: parentNode.id,
    //     };

    //     const newEdge = {
    //         id: nanoid(),
    //         source: parentNode.id,
    //         target: newNode.id,
    //     };

    //     set({
    //         nodes: [...get().nodes, newNode],
    //         edges: [...get().edges, newEdge],
    //     });
    // },
}));
