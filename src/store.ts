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
import { v7 as uuidv7 } from "uuid";

import { configureGraphElements } from "./Flow.tsx";
import { getGraph as createGraph, setAllAncestorsToUnresolved, setAncestorsToResolved } from "./utils/getGraph.ts";
import { CurrentState } from "@/types/currentState.ts";
import type { WorkItemNode } from "@/types/workItemNode.ts";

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
    addNode: () => void;
    deleteNode: (nodeId: string) => void;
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
        // 1. Create a new Graph for traversal
        const graph = createGraph(get().nodes, get().edges);

        switch (newState) {
            case CurrentState.UNRESOLVED || CurrentState.LATER: {
                setAllAncestorsToUnresolved(clickedNode, CurrentState.UNRESOLVED);
                get().updateLayout(get().nodes, get().edges);
                break;
            }
            case CurrentState.RESOLVED: {
                setAncestorsToResolved(clickedNode);
                get().updateLayout(get().nodes, get().edges);
                break;
            }
            case CurrentState.LATER: {
                /**
                 * check if currentNode is a child node or not
                 * set all of its ancestors to "unresolved"
                 */
                setAllAncestorsToUnresolved(clickedNode, CurrentState.LATER);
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
    addNode: () => {
        const newNode: WorkItemNode = {
            id: uuidv7(),
            data: { label: "New work item", notes: "", currentState: CurrentState.UNRESOLVED },
            position: { x: 0, y: 0 },
        };
        get().nodes.push(newNode);
        get().updateLayout(get().nodes, get().edges);
    },
    deleteNode: (nodeId: string) => {
        const remainingNodes: WorkItemNode[] = get().nodes.filter((node) => node.id !== nodeId);

        // Also delete edges that are connected to the deleted node
        const remainingEdges: Edge[] = get().edges.filter((edge) => edge.source !== nodeId);

        get().updateLayout(remainingNodes, remainingEdges);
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
