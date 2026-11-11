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

import { configureGraphElements, setNodesBackgroundColor } from "@/renderer/utils/configureGraphElements.ts";
import type { WorkItemNode } from "@/types/workItemNode.ts";
import { Direction } from "@/types/direction.ts";
import { Command } from "./Command.ts";
import { AddNodeCommand } from "./AddNodeCommand.ts";
import { AddConnectedToNodeCommand } from "./AddChildNodeCommand.ts";
import { AddEdgeCommand } from "./AddEdgeCommand.ts";
import { DeleteNodeCommand } from "./DeleteNodeCommand.ts";
import { DeleteNodesCommand } from "./DeleteNodesCommand.ts";
import { UpdateNodeCommand } from "./UpdateNodeCommand.ts";
import { CurrentStatus } from "@/types/currentStatus.ts";
import { SettingsObj } from "@/types/schema.ts";
import { unSavedChangesExists } from "@/renderer/Flow.tsx";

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
    updateLayout: () => void;
    onNodesChange: OnNodesChange<WorkItemNode>;
    onEdgesChange: OnEdgesChange;
    updateNodeContent: (node: WorkItemNode, label: string, notes: string, currentStatus: CurrentStatus) => void;
    addNode: (newNode: WorkItemNode) => void;
    deleteNode: (nodeId: string) => void;
    deleteNodes: (nodeIds: Set<string>) => void;
    addNewEdge: (sourceId: string, targetId: string) => void;
    addConnectedToNode: (parentNode: InternalNode, position: XYPosition, isFromTargetHandle: boolean) => void;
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
        setSettings(settings: SettingsObj): void {
            get().settings = settings;
        },
        executeCommand(command): void {
            unSavedChangesExists.status = true;

            const state = get();
            command.doIt(state);
            // console.log("state after executeCommand:", state);

            const layoutedNodesEdges = configureGraphElements(
                state.nodes,
                state.edges,
                state.settings.direction,
                state.settings.isAutoLayout,
            );
            let newNodes = layoutedNodesEdges.nodes;
            const newEdges = layoutedNodesEdges.edges;
            newNodes = setNodesBackgroundColor(newNodes, state.settings.isApplyColor);
            // console.log("nodes:", newNodes);
            // console.log("edges:", newEdges);
            set((current) => ({
                nodes: [...newNodes],
                edges: [...newEdges],
                undoStack: [...current.undoStack, command], // push the command to the undoStack
                redoStack: [], // wipes out redoStack after user performs a new action
            }));
        },
        undo(): void {
            const state = get();
            if (state.undoStack.length === 0) {
                return;
            }
            const command = state.undoStack[state.undoStack.length - 1];
            command.undo(state);
            console.log("stateAfterUndo:", state);

            const layoutedNodesEdges = configureGraphElements(
                state.nodes,
                state.edges,
                state.settings.direction,
                state.settings.isAutoLayout,
            );
            let newNodes = layoutedNodesEdges.nodes;
            const newEdges = layoutedNodesEdges.edges;
            newNodes = setNodesBackgroundColor(newNodes, state.settings.isApplyColor);
            set((current) => ({
                nodes: [...newNodes],
                edges: [...newEdges],
                undoStack: current.undoStack.slice(0, -1),
                redoStack: [...current.redoStack, command],
            }));
        },
        redo(): void {
            const state = get();
            if (state.redoStack.length === 0) {
                return;
            }
            const command = state.redoStack[state.redoStack.length - 1];
            command.doIt(state);
            console.log("stateAfterRedo:", state);

            const layoutedNodesEdges = configureGraphElements(
                state.nodes,
                state.edges,
                state.settings.direction,
                state.settings.isAutoLayout,
            );
            let newNodes = layoutedNodesEdges.nodes;
            const newEdges = layoutedNodesEdges.edges;
            newNodes = setNodesBackgroundColor(newNodes, state.settings.isApplyColor);
            set((current) => ({
                nodes: [...newNodes],
                edges: [...newEdges],
                undoStack: [...current.undoStack, command],
                redoStack: current.redoStack.slice(0, -1),
            }));
        },
        /**
         * Repositions all nodes and edges in the graph by applying the dagre algorithm.
         * Note: No need to create a new array of nodes or edges before passing in the parameters
         */
        updateLayout(): void {
            const state = get();

            const layoutedNodesEdges = configureGraphElements(state.nodes, state.edges, state.settings.direction, true);
            let newNodes = layoutedNodesEdges.nodes;
            const newEdges = layoutedNodesEdges.edges;

            newNodes = setNodesBackgroundColor(newNodes, state.settings.isApplyColor);
            console.log("newNodes:", newNodes);
            console.log("newEdges:", newEdges);
            set((current) => ({
                nodes: [...newNodes],
                edges: [...newEdges],
                settings: { ...current.settings },
            }));
        },
        onNodesChange(changes: NodeChange<WorkItemNode>[]): void {
            set({
                nodes: applyNodeChanges<WorkItemNode>(changes, get().nodes),
            });
        },
        onEdgesChange(changes: EdgeChange[]): void {
            set({
                edges: applyEdgeChanges(changes, get().edges),
            });
        },

        addNode(newNode: WorkItemNode): void {
            get().executeCommand(new AddNodeCommand(newNode));
        },
        deleteNode(nodeId: string): void {
            get().executeCommand(new DeleteNodeCommand(nodeId));
        },
        deleteNodes(nodeIds: Set<string>): void {
            get().executeCommand(new DeleteNodesCommand(nodeIds));
        },
        updateNodeContent(node: WorkItemNode, label: string, notes: string, currentStatus: CurrentStatus): void {
            get().executeCommand(new UpdateNodeCommand(node, label, notes, currentStatus));
        },
        addNewEdge(sourceId: string, targetId: string): void {
            get().executeCommand(new AddEdgeCommand(sourceId, targetId));
        },
        addConnectedToNode(connectedFromNode: InternalNode, position: XYPosition, isFromTargetHandle: boolean): void {
            get().executeCommand(new AddConnectedToNodeCommand(connectedFromNode, position, isFromTargetHandle));
        },
    };
});
