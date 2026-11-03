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

import { configureGraphElements, setNodesBackgroundColor } from "@/renderer/utils/configureGraphElements.ts";
import type { WorkItemNode } from "@/types/workItemNode.ts";
import { Direction } from "@/types/direction.ts";
import { Command } from "./Command.ts";
import { AddNodeCommand } from "./AddNodeCommand.ts";
import { AddChildNodeCommand } from "./AddChildNodeCommand.ts";
import { AddEdgeCommand } from "./AddEdgeCommand.ts";
import { DeleteNodeCommand } from "./DeleteNodeCommand.ts";
import { DeleteNodesCommand } from "./DeleteNodesCommand.ts";
import { UpdateNodeCommand } from "./UpdateNodeCommand.ts";
import { CurrentStatus } from "@/types/currentStatus.ts";
import { SettingsObj } from "@/types/settingsObj.ts";

export type PlanningAppState = {
    nodes: WorkItemNode[];
    edges: Edge[];
    undoStack: Command[];
    redoStack: Command[];
    settings: SettingsObj;
    setSettings: (settings: SettingsObj) => void;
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
        settings: {
            // will be overwritten after fetching user preferences from main process
            isApplyColor: false,
            isAutoLayout: false,
            direction: Direction.BT,
        },
        setSettings(settings: SettingsObj) {
            get().settings = settings;
        },
        executeCommand(command) {
            const state = get();
            command.doIt(state);
            console.log("state after executeCommand:", state);

            let newNodes = state.nodes;
            let newEdges = state.edges;
            if (state.settings.isAutoLayout) {
                const layoutedNodesEdges = configureGraphElements(state.nodes, state.edges, state.settings.direction);
                newNodes = layoutedNodesEdges.nodes;
                newEdges = layoutedNodesEdges.edges;
            }
            newNodes = setNodesBackgroundColor(newNodes, state.settings.isApplyColor);
            set((current) => ({
                nodes: [...newNodes],
                edges: [...newEdges],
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

            let newNodes = state.nodes;
            let newEdges = state.edges;
            if (state.settings.isAutoLayout) {
                const layoutedNodesEdges = configureGraphElements(state.nodes, state.edges, state.settings.direction);
                newNodes = layoutedNodesEdges.nodes;
                newEdges = layoutedNodesEdges.edges;
            }
            newNodes = setNodesBackgroundColor(newNodes, state.settings.isApplyColor);
            set((current) => ({
                nodes: [...newNodes],
                edges: [...newEdges],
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

            let newNodes = state.nodes;
            let newEdges = state.edges;
            if (state.settings.isAutoLayout) {
                const layoutedNodesEdges = configureGraphElements(state.nodes, state.edges, state.settings.direction);
                newNodes = layoutedNodesEdges.nodes;
                newEdges = layoutedNodesEdges.edges;
            }
            newNodes = setNodesBackgroundColor(newNodes, state.settings.isApplyColor);
            set((current) => ({
                nodes: [...newNodes],
                edges: [...newEdges],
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

            const layoutedNodesEdges = configureGraphElements(nodes, edges, state.settings.direction);
            let newNodes = layoutedNodesEdges.nodes;
            const newEdges = layoutedNodesEdges.edges;

            newNodes = setNodesBackgroundColor(newNodes, state.settings.isApplyColor);

            set((current) => ({
                nodes: [...newNodes],
                edges: [...newEdges],
                settings: { ...current.settings },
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
