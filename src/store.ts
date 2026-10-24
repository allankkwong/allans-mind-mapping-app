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
import { nanoid } from "nanoid/non-secure";

// import { MindMapNode } from "./types";
export type CurrentState = "unresolved" | "resolved" | "later";

export type WorkItemNodeData = {
    label: string;
    currentState: string;
};

export type WorkItemNode = Node<WorkItemNodeData, "work-item">;

// // interface StoreState<A extends TaskNodeData, B extends string> {
// //     workItems: Node<TaskNodeData, string>[]
// //     parentChildRelationships: Edge[]
// // }
// interface StoreState<A extends TaskNodeData, B extends string> {
//     workItems: Node<A, B>[];
//     parentChildRelationships: Edge[];
//     addWorkItem: (item: Node<A, B>) => void;
// }

// // Creates a store
// const useStore = create<StoreState<TaskNodeData, string>>()((set) => ({
//     workItems: [],
//     parentChildRelationships: [],
//     addWorkItem: (newItem: Node<TaskNodeData, string>) =>
//         set((state) => ({ workItems: [...state.workItems, newItem] })),
// }));

export type PlanningAppState = {
    nodes: WorkItemNode[];
    edges: Edge[];
    setNodes: (nodes: WorkItemNode[]) => void;
    setEdges: (edges: Edge[]) => void;
    onNodesChange: OnNodesChange<WorkItemNode>;
    onEdgesChange: OnEdgesChange;
    updateNodeLabel: (nodeId: string, label: string) => void;
    // addChildNode: (parentNode: InternalNode, position: XYPosition) => void;
};

export const usePlanningAppStore = create<PlanningAppState>((set, get) => ({
    nodes: [],
    edges: [],
    setNodes: (nodes) => set({ nodes }),
    setEdges: (edges) => set({ edges }),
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
