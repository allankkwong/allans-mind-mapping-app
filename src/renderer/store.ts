import {
    Edge,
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
import {
    addAdjacentNodesToDataObj,
    setAllAncestorsToUnresolved,
    setAncestorsToResolved,
} from "./utils/addAdjacentNodesToDataObj.ts";
import { CurrentStatus } from "@/types/currentStatus.ts";
import type { WorkItemNode } from "@/types/workItemNode.ts";

export type PlanningAppState = {
    nodes: WorkItemNode[];
    edges: Edge[];
    updateLayout: (nodes: WorkItemNode[], edges: Edge[]) => void;
    setNodes: (nodes: WorkItemNode[]) => void;
    setEdges: (edges: Edge[]) => void;
    onNodesChange: OnNodesChange<WorkItemNode>;
    onEdgesChange: OnEdgesChange;
    // setWorkItemCurrentStatus: (clickedNode: WorkItemNode, newState: CurrentStatus) => void;
    updateNodeContent: (nodeId: string, label: string, notes: string) => void;
    addNode: () => void;
    deleteNode: (nodeId: string) => void;
    // addChildNode: (parentNode: InternalNode, position: XYPosition) => void;
};

export const usePlanningAppStore = create<PlanningAppState>((set, get) => ({
    nodes: [],
    edges: [],
    setNodes: (nodes) => set({ nodes }),
    setEdges: (edges) => set({ edges }),
    /**
     * Updates the layout and re-renders the React Flow graph.
     * Note: No need to create a new array of nodes or edges before passing in the parameters
     * @param nodes a list of nodes
     * @param edges a list of edges
     */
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
    // setWorkItemCurrentStatus: (clickedNode: WorkItemNode, newState: CurrentStatus) => {
    //     // 1. Create a new Graph for traversal
    //     const graph = addAdjacentNodesToDataObj(get().nodes, get().edges);

    //     switch (newState) {
    //         case CurrentStatus.UNRESOLVED || CurrentStatus.LATER: {
    //             setAllAncestorsToUnresolved(clickedNode, CurrentStatus.UNRESOLVED);
    //             get().updateLayout(get().nodes, get().edges);
    //             break;
    //         }
    //         case CurrentStatus.RESOLVED: {
    //             setAncestorsToResolved(clickedNode);
    //             get().updateLayout(get().nodes, get().edges);
    //             break;
    //         }
    //         case CurrentStatus.LATER: {
    //             /**
    //              * check if currentNode is a child node or not
    //              * set all of its ancestors to "unresolved"
    //              */
    //             setAllAncestorsToUnresolved(clickedNode, CurrentStatus.LATER);
    //             get().updateLayout(get().nodes, get().edges);
    //             break;
    //         }
    //         default: {
    //             console.error("Invalid current status");
    //         }
    //     }
    // },
    updateNodeContent: (nodeId: string, label: string, notes: string) => {
        set({
            nodes: get().nodes.map((node) => {
                if (node.id === nodeId) {
                    // it's important to create a new node here, to inform React Flow about the changes
                    return {
                        ...node,
                        data: { ...node.data, label, notes },
                    };
                }

                return node;
            }),
        });
    },
    addNode: () => {
        const newNode: WorkItemNode = {
            id: uuidv7(),
            data: { label: "New work item", notes: "", currentStatus: CurrentStatus.UNRESOLVED },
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
