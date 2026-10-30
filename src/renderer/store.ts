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

import { dagreGraph, redoStack, undoStack } from "./Flow.tsx";
import { configureGraphElements } from "@/renderer/utils/configureGraphElements.ts";
import type { WorkItemNode } from "@/types/workItemNode.ts";
import { Direction } from "@/types/direction.ts";
import { NODE_WIDTH, NODE_HEIGHT } from "@/renderer/utils/nodeSize.ts";
import { Command } from "./utils/Command.ts";
import { AddNodeCommand } from "./utils/AddNodeCommand.ts";
import { DeleteNodeCommand } from "./utils/DeleteNodeCommand.ts";
import { DeleteNodesCommand } from "./utils/DeleteNodesCommand.ts";

export type PlanningAppState = {
    nodes: WorkItemNode[];
    edges: Edge[];
    undoStack: Command[];
    redoStack: Command[];
    executeCommand: (command: Command) => void;
    undo: () => void;
    redo: () => void;
    updateLayout: (nodes: WorkItemNode[], edges: Edge[]) => void;
    setNodes: (nodes: WorkItemNode[]) => void;
    setEdges: (edges: Edge[]) => void;
    onNodesChange: OnNodesChange<WorkItemNode>;
    onEdgesChange: OnEdgesChange;
    updateNodeContent: (nodeId: string, label: string, notes: string) => void;
    addNode: (newNode: WorkItemNode) => void;
    deleteNode: (nodeId: string) => void;
    deleteNodes: (nodeIds: Set<string>) => void;
    // addChildNode: (parentNode: InternalNode, position: XYPosition) => void;
};

export const usePlanningAppStore = create<PlanningAppState>((set, get) => {
    return {
        nodes: [],
        edges: [],
        undoStack: [],
        redoStack: [],

        executeCommand: (command) => {
            const state = get();
            command.doIt(state);

            const { nodes: layoutedNodes, edges: layoutedEdges } = configureGraphElements(
                state.nodes,
                state.edges,
                Direction.TB,
                dagreGraph,
                NODE_WIDTH,
                NODE_HEIGHT,
            );
            set((current) => ({
                nodes: [...layoutedNodes],
                edges: [...layoutedEdges],

                undoStack: [...current.undoStack, command],

                // A new operation invalidates redo history.
                redoStack: [],
            }));
        },
        undo: () => {
            const state = get();

            if (state.undoStack.length === 0) return;

            const command = state.undoStack[state.undoStack.length - 1];
            command.undo(state);
            console.log("stateAfterUndo:", state);
            const { nodes: layoutedNodes, edges: layoutedEdges } = configureGraphElements(
                state.nodes,
                state.edges,
                Direction.TB,
                dagreGraph,
                NODE_WIDTH,
                NODE_HEIGHT,
            );
            set((current) => ({
                nodes: [...layoutedNodes],
                edges: [...layoutedEdges],

                undoStack: current.undoStack.slice(0, -1),
                redoStack: [...current.redoStack, command],
            }));
        },
        redo: () => {
            const state = get();

            if (state.redoStack.length === 0) return;

            const command = state.redoStack[state.redoStack.length - 1];
            command.doIt(state);
            console.log("stateAfterRedo:", state);
            const { nodes: layoutedNodes, edges: layoutedEdges } = configureGraphElements(
                state.nodes,
                state.edges,
                Direction.TB,
                dagreGraph,
                NODE_WIDTH,
                NODE_HEIGHT,
            );
            set((current) => ({
                nodes: [...layoutedNodes],
                edges: [...layoutedEdges],

                undoStack: [...current.undoStack, command],
                redoStack: current.redoStack.slice(0, -1),
            }));
        },
        setNodes: (nodes) => set({ nodes }),
        setEdges: (edges) => set({ edges }),
        /**
         * Updates the layout and re-renders the React Flow graph.
         * Note: No need to create a new array of nodes or edges before passing in the parameters
         * @param nodes a list of nodes
         * @param edges a list of edges
         */
        updateLayout: (nodes: WorkItemNode[], edges: Edge[]) => {
            const { nodes: layoutedNodes, edges: layoutedEdges } = configureGraphElements(
                nodes,
                edges,
                Direction.TB,
                dagreGraph,
                NODE_WIDTH,
                NODE_HEIGHT,
            );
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
        addNode: (newNode: WorkItemNode) => {
            // const addCommand: Command = new AddCommand(newNode);
            // undoStack.push(addCommand);
            // addCommand.doIt();
            // redoStack.clear();
            // // get().nodes.push(newNode);
            // get().updateLayout(get().nodes, get().edges);
            get().executeCommand(new AddNodeCommand(newNode));
        },
        deleteNode(nodeId: string) {
            const state = get();

            const command = new DeleteNodeCommand(nodeId);

            state.executeCommand(command);
            // const remainingNodes: WorkItemNode[] = get().nodes.filter((node) => node.id !== nodeId);
            // // Also delete edges that are connected to the deleted node
            // const remainingEdges: Edge[] = get().edges.filter(
            //     (edge) => edge.source !== nodeId || edge.target !== nodeId,
            // );

            // get().updateLayout(remainingNodes, remainingEdges);
        },
        deleteNodes(nodeIds: Set<string>) {
            get().executeCommand(new DeleteNodesCommand(nodeIds));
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
    };
});
