import { create } from "zustand";
import type { Edge, Node, XYPosition } from "@xyflow/react";

export type CurrentState = "unresolved" | "resolved" | "later";

export type TaskNodeData = {
    label: string;
    currentState: string;
};

// interface StoreState<A extends TaskNodeData, B extends string> {
//     workItems: Node<TaskNodeData, string>[]
//     parentChildRelationships: Edge[]
// }
interface StoreState<A extends TaskNodeData, B extends string> {
    workItems: Node<A, B>[];
    parentChildRelationships: Edge[];
    addWorkItem: (item: Node<A, B>) => void;
}

// Creates a store
const useStore = create<StoreState<TaskNodeData, string>>()((set) => ({
    workItems: [],
    parentChildRelationships: [],
    addWorkItem: (newItem: Node<TaskNodeData, string>) =>
        set((state) => ({ workItems: [...state.workItems, newItem] })),
}));
