import {
    Connection,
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

import { dagreGraph } from "../Flow.tsx";
import { configureGraphElements, setNodesColor } from "@/renderer/utils/configureGraphElements.ts";
import type { WorkItemNode } from "@/types/workItemNode.ts";
import { Direction } from "@/types/direction.ts";
import { NODE_WIDTH, NODE_HEIGHT } from "@/renderer/utils/nodeSize.ts";
import { Command } from "./Command.ts";
import { AddNodeCommand } from "./AddNodeCommand.ts";
import { AddChildNodeCommand } from "./AddChildNodeCommand.ts";
import { AddEdgeCommand } from "./AddEdgeCommand.ts";
import { DeleteNodeCommand } from "./DeleteNodeCommand.ts";
import { DeleteNodesCommand } from "./DeleteNodesCommand.ts";
import { UpdateNodeCommand } from "./UpdateNodeCommand.ts";
import { CurrentStatus } from "@/types/currentStatus.ts";

export type PlanningAppState = {
    nodes: WorkItemNode[];
    edges: Edge[];
    undoStack: Command[];
    redoStack: Command[];
    isApplyColor: boolean;
    isAutoLayout: boolean;
    setApplyColor: (isApplyColor: boolean) => void;
    setAutoLayout: (isAutoLayout: boolean) => void;
    executeCommand: (command: Command) => void;
    undo: () => void;
    redo: () => void;
    updateLayout: (nodes: WorkItemNode[], edges: Edge[]) => void;
    setNodes: (nodes: WorkItemNode[]) => void;
    setEdges: (edges: Edge[]) => void;
    onNodesChange: OnNodesChange<WorkItemNode>;
    onEdgesChange: OnEdgesChange;
    updateNodeContent: (node: WorkItemNode, label: string, notes: string, currentStatus: CurrentStatus) => void;
    addNode: (newNode: WorkItemNode) => void;
    deleteNode: (nodeId: string) => void;
    deleteNodes: (nodeIds: Set<string>) => void;
    addNewEdge: (sourceId: string, targetId: string) => void;
    addChildNode: (parentNode: InternalNode, position: XYPosition) => void;
};

export const usePlanningAppStore = create<PlanningAppState>((set, get) => {
    return {
        nodes: [],
        edges: [],
        undoStack: [],
        redoStack: [],
        isApplyColor: false,
        isAutoLayout: false,
        setApplyColor(isApplyColor: boolean) {
            get().isApplyColor = isApplyColor;
        },
        setAutoLayout(isAutoLayout: boolean) {
            get().isAutoLayout = isAutoLayout;
        },
        executeCommand(command) {
            const state = get();
            command.doIt(state);
            console.log("state after executeCommand:", state);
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
                undoStack: [...current.undoStack, command], // push the command to the undoStack
                redoStack: [], // wipes out redoStack after user performs a new action
            }));
        },
        undo() {
            const state = get();
            if (state.undoStack.length === 0) {
                return;
            }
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
        redo() {
            const state = get();
            if (state.redoStack.length === 0) {
                return;
            }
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
            const state = get();
            let newNodes: WorkItemNode[] = nodes;
            let newEdges: Edge[] = edges;
            if (state.isAutoLayout) {
                const { nodes: layoutedNodes, edges: layoutedEdges } = configureGraphElements(
                    nodes,
                    edges,
                    Direction.TB,
                    dagreGraph,
                    NODE_WIDTH,
                    NODE_HEIGHT,
                );
                newNodes = layoutedNodes;
                newEdges = layoutedEdges;
            }
            console.log("state.isApplyColor", state.isApplyColor);

            const { nodes: coloredNodes, edges: coloredEdges } = setNodesColor(newNodes, newEdges, state.isApplyColor);
            newNodes = coloredNodes;
            newEdges = coloredEdges;
            set((current) => ({
                nodes: [...newNodes],
                edges: [...newEdges],
                isApplyColor: current.isApplyColor,
                isAutoLayout: current.isAutoLayout,
            }));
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

        addNode(newNode: WorkItemNode) {
            get().executeCommand(new AddNodeCommand(newNode));
        },
        deleteNode(nodeId: string) {
            get().executeCommand(new DeleteNodeCommand(nodeId));
        },
        deleteNodes(nodeIds: Set<string>) {
            get().executeCommand(new DeleteNodesCommand(nodeIds));
        },
        updateNodeContent(node: WorkItemNode, label: string, notes: string, currentStatus: CurrentStatus) {
            get().executeCommand(new UpdateNodeCommand(node, label, notes, currentStatus));
        },
        addNewEdge(sourceId: string, targetId: string) {
            get().executeCommand(new AddEdgeCommand(sourceId, targetId));
        },
        addChildNode: (parentNode: InternalNode, position: XYPosition) => {
            get().executeCommand(new AddChildNodeCommand(parentNode, position));
        },
    };
});
