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
import { unSavedChangesExists } from "@/renderer/AppContainer.tsx";
import { Graph } from "@/types/schema.ts";
import { type GraphData } from "@/types/graphData.ts";
import { getActiveGraphFromStore } from "./getActiveGraphFromStore.ts";

export type PlanningAppState = {
    activeGraphId: string | null;
    graphs: Graph[];
    graphCache: Map<string, GraphData>;
    settings: SettingsObj;
    setSettings: (settings: SettingsObj) => void;
    createNewGraph: (title: string) => void;
    deleteGraph: (graphId: string) => void;
    getGraphNameById: (graphId: string) => string | undefined;
    renameGraph: (graphId: string, newName: string) => void;
    setGraphsInStore: (graphData: GraphData) => void;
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
        activeGraphId: null,
        graphs: [],
        graphCache: new Map<string, GraphData>(),
        // nodes: [],
        // edges: [],
        // undoStack: [],
        // redoStack: [],
        settings: {
            // will be overwritten after fetching user preferences from main process
            isApplyColor: false,
            isAutoLayout: false,
            direction: Direction.BT,
        },
        setSettings(settings: SettingsObj): void {
            get().settings = settings;
        },
        createNewGraph(title: string): void {
            const graphId = uuidv7();
            set((state) => ({
                graphs: [...state.graphs, { id: graphId, name: title }],
                graphCache: new Map(state.graphCache).set(graphId, {
                    nodes: [],
                    edges: [],
                    undoStack: [],
                    redoStack: [],
                }),
            }));
        },
        deleteGraph(graphId: string): void {
            set((state) => ({
                graphs: state.graphs.filter((graph) => graph.id !== graphId),
            }));
        },
        getGraphNameById(graphId: string): string | undefined {
            const graph = get().graphs.find((currentGraph) => currentGraph.id === graphId);
            if (graph === undefined) {
                return undefined;
            } else {
                return graph.name;
            }
        },
        renameGraph(graphId: string, newName: string): void {
            // const state = get();
            set((state) => ({
                graphs: state.graphs.map((currentGraph) =>
                    currentGraph.id === graphId
                        ? {
                              ...currentGraph,
                              name: newName,
                          }
                        : currentGraph,
                ),
            }));
        },
        setGraphsInStore(graphData: GraphData) {
            set((state) => {
                if (state.activeGraphId === null) {
                    throw new Error("ERROR in setGraphsInStore(): None of the graphs in app are currently active.");
                }

                const nextGraphCache = new Map<string, GraphData>(state.graphCache);
                nextGraphCache.set(state.activeGraphId, graphData);
                return { graphCache: nextGraphCache };
            });
        },

        executeCommand(command): void {
            unSavedChangesExists.status = true;

            const state = get();
            const graph = getActiveGraphFromStore(state);
            command.doIt(graph);
            // console.log("state after executeCommand:", state);

            let newNodes = configureGraphElements(
                graph.nodes,
                graph.edges,
                state.settings.direction,
                state.settings.isAutoLayout,
            );
            newNodes = setNodesBackgroundColor(newNodes, state.settings.isApplyColor);
            // console.log("nodes:", newNodes);
            // console.log("edges:", newEdges);

            state.setGraphsInStore({
                nodes: newNodes,
                edges: graph.edges, // TODO: do i need to include edges here
                undoStack: [...graph.undoStack, command], // push the command to the undoStack
                redoStack: [], // wipes out redoStack after user performs a new action
            });
        },
        undo(): void {
            const state = get();
            const graph = getActiveGraphFromStore(state);

            if (graph.undoStack.length === 0) {
                return;
            }
            const command = graph.undoStack[graph.undoStack.length - 1];
            command.undo(graph);
            // console.log("stateAfterUndo:", graph);

            let newNodes = configureGraphElements(
                graph.nodes,
                graph.edges,
                state.settings.direction,
                state.settings.isAutoLayout,
            );

            newNodes = setNodesBackgroundColor(newNodes, state.settings.isApplyColor);
            state.setGraphsInStore({
                nodes: newNodes,
                edges: graph.edges,
                undoStack: graph.undoStack.slice(0, -1), // push the command to the undoStack
                redoStack: [...graph.redoStack, command], // wipes out redoStack after user performs a new action
            });
        },
        redo(): void {
            const state = get();
            const graph = getActiveGraphFromStore(state);

            if (graph.redoStack.length === 0) {
                return;
            }
            const command = graph.redoStack[graph.redoStack.length - 1];
            command.doIt(graph);
            // console.log("stateAfterRedo:", state);

            let newNodes = configureGraphElements(
                graph.nodes,
                graph.edges,
                state.settings.direction,
                state.settings.isAutoLayout,
            );
            newNodes = setNodesBackgroundColor(newNodes, state.settings.isApplyColor);
            state.setGraphsInStore({
                nodes: newNodes,
                edges: graph.edges,
                undoStack: [...graph.undoStack, command], // push the command to the undoStack
                redoStack: graph.redoStack.slice(0, -1), // wipes out redoStack after user performs a new action
            });
        },
        /**
         * Repositions all nodes and edges in the graph by applying the dagre algorithm.
         * Note: No need to create a new array of nodes or edges before passing in the parameters
         */
        updateLayout(): void {
            const state = get();
            const graph = getActiveGraphFromStore(state);

            let newNodes = configureGraphElements(graph.nodes, graph.edges, state.settings.direction, true);

            newNodes = setNodesBackgroundColor(newNodes, state.settings.isApplyColor);
            state.setGraphsInStore({
                nodes: newNodes,
                edges: graph.edges,
                undoStack: graph.undoStack,
                redoStack: graph.redoStack,
            });
            set((state) => ({
                settings: state.settings,
            }));
        },
        onNodesChange(changes: NodeChange<WorkItemNode>[]): void {
            const state = get();
            const graph = getActiveGraphFromStore(state);
            state.setGraphsInStore({
                nodes: applyNodeChanges<WorkItemNode>(changes, graph.nodes),
                edges: graph.edges,
                undoStack: graph.undoStack,
                redoStack: graph.redoStack,
            });
        },
        onEdgesChange(changes: EdgeChange[]): void {
            const state = get();
            const graph = getActiveGraphFromStore(state);
            state.setGraphsInStore({
                nodes: graph.nodes,
                edges: applyEdgeChanges(changes, graph.edges),
                undoStack: graph.undoStack,
                redoStack: graph.redoStack,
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
