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
import { GraphMetadata } from "@/types/schema.ts";
import { type GraphData } from "@/types/graphData.ts";

export type PlanningAppState = {
    hasUnsavedAppLevelChanges: boolean;
    activeGraphId: string | null;
    graphs: GraphMetadata[];
    graphCache: Map<string, GraphData>;
    settings: SettingsObj;
    setSettings: (settings: SettingsObj) => void;
    getAllUnsavedChangesStatus: () => boolean;
    setAllUnsavedChangesStatusToFalse: () => void;
    setUnsavedChangesStatusOfActiveGraphAndSettingsToFalse: () => void;
    getActiveGraphFromStore: () => GraphData;
    createNewGraph: (title: string) => void;
    deleteGraph: (graphId: string) => void;
    getGraphTitleById: (graphId: string) => string;
    renameGraph: (graphId: string, newName: string) => void;
    getNewGraphCacheWithUpdatedActiveGraphData: (graphData: GraphData) => Map<string, GraphData>;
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
        hasUnsavedAppLevelChanges: false,
        activeGraphId: null,
        graphs: [],
        graphCache: new Map<string, GraphData>(),
        settings: {
            // will be overwritten after fetching user preferences from main process
            isApplyColor: false,
            isAutoLayout: false,
            direction: Direction.TB,
        },
        setSettings(settings: SettingsObj) {
            const state = usePlanningAppStore.getState();
            const graph = state.getActiveGraphFromStore();

            // configure according to new settings
            let newNodes = configureGraphElements(graph.nodes, graph.edges, settings.direction, true);
            newNodes = setNodesBackgroundColor(newNodes, settings.isApplyColor);

            // update graph data of the active graph
            const nextGraphCache = state.getNewGraphCacheWithUpdatedActiveGraphData({
                nodes: newNodes,
                edges: graph.edges,
                undoStack: graph.undoStack,
                redoStack: graph.redoStack,
            });

            // update zustand store and trigger re-rendering
            set({
                settings: settings,
                graphCache: nextGraphCache,
                hasUnsavedAppLevelChanges: true,
            });
        },
        getAllUnsavedChangesStatus(): boolean {
            const state = get();
            return state.hasUnsavedAppLevelChanges || state.graphs.every((graph) => graph.hasUnsavedChanges);
        },

        /**
         * Sets the following to false:
         * 1. hasUnsavedAppLevelChanges for app level changes
         * 2. hasUnsavedChanges for ALL graphs in graph cache
         */
        setAllUnsavedChangesStatusToFalse(): void {
            set((state) => ({
                graphs: state.graphs.map((currentGraph) => ({
                    ...currentGraph,
                    hasUnsavedChanges: false,
                })),
                hasUnsavedAppLevelChanges: false,
            }));
        },

        /**
         * Sets the following to false:
         * 1. hasUnsavedAppLevelChanges for app level changes
         * 2. hasUnsavedChanges for the active graph
         */
        setUnsavedChangesStatusOfActiveGraphAndSettingsToFalse(): void {
            set((state) => ({
                graphs: state.graphs.map((currentGraph) => {
                    if (currentGraph.id === state.activeGraphId) {
                        return {
                            ...currentGraph,
                            hasUnsavedChanges: false,
                        };
                    } else {
                        return currentGraph;
                    }
                }),
                hasUnsavedAppLevelChanges: false,
            }));
        },
        getActiveGraphFromStore(): GraphData {
            const state = get();
            const activeGraphId = state.activeGraphId;
            if (activeGraphId === null) {
                throw new Error("ERROR in getActiveGraphFromStore(): None of the graphs in app are currently active.");
            }

            const graph = state.graphCache.get(activeGraphId);
            if (graph === undefined) {
                throw new Error(`ERROR: graphId ${activeGraphId} NOT FOUND in state.graphCache`);
            }
            return graph;
        },
        createNewGraph(title: string): void {
            const graphId = uuidv7();
            set((state) => ({
                graphs: [...state.graphs, { id: graphId, title: title, hasUnsavedChanges: false }],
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
        getGraphTitleById(graphId: string): string {
            const graph = get().graphs.find((currentGraph) => currentGraph.id === graphId);
            if (graph === undefined) {
                throw new Error(`ERROR occured in getGraphTitleById(). Cannot find graph with the graphId ${graphId}.`);
            }

            return graph.title;
        },
        renameGraph(graphId: string, newName: string): void {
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

        /**
         * This method returns a new graphCache object with updated graph data for the active graph and eveything the same for other graphs
         * @param graphData data of the currently active graph
         */
        getNewGraphCacheWithUpdatedActiveGraphData(graphData: GraphData): Map<string, GraphData> {
            const state = get();

            if (state.activeGraphId === null) {
                throw new Error(
                    "ERROR in updatesActiveGraphInStore(): None of the graphs in app are currently active.",
                );
            }

            const nextGraphCache = new Map<string, GraphData>(state.graphCache);
            nextGraphCache.set(state.activeGraphId, graphData);
            return nextGraphCache;
        },
        executeCommand(command): void {
            const state = get();
            const graph = state.getActiveGraphFromStore();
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

            // update the active graph
            const nextGraphCache = state.getNewGraphCacheWithUpdatedActiveGraphData({
                nodes: newNodes,
                edges: graph.edges,
                undoStack: [...graph.undoStack, command], // push the command to the undoStack
                redoStack: [], // wipes out redoStack after user performs a new action
            });

            // update zustand store and trigger re-rendering
            set((current) => ({
                graphCache: nextGraphCache,
                graphs: current.graphs.map((graph) => {
                    if (graph.id === state.activeGraphId) {
                        return {
                            ...graph,
                            hasUnsavedChanges: true,
                        };
                    } else {
                        return graph;
                    }
                }),
            }));
        },
        undo(): void {
            const state = get();
            const graph = state.getActiveGraphFromStore();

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
            const nextGraphCache = state.getNewGraphCacheWithUpdatedActiveGraphData({
                nodes: newNodes,
                edges: graph.edges,
                undoStack: graph.undoStack.slice(0, -1), // push the command to the undoStack
                redoStack: [...graph.redoStack, command], // wipes out redoStack after user performs a new action
            });
            set({
                graphCache: nextGraphCache,
            });
        },
        redo(): void {
            const state = get();
            const graph = state.getActiveGraphFromStore();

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

            const nextGraphCache = state.getNewGraphCacheWithUpdatedActiveGraphData({
                nodes: newNodes,
                edges: graph.edges,
                undoStack: graph.undoStack.slice(0, -1), // push the command to the undoStack
                redoStack: [...graph.redoStack, command], // wipes out redoStack after user performs a new action
            });
            set({
                graphCache: nextGraphCache,
            });
        },
        /**
         * Repositions all nodes and edges in the graph by applying the dagre algorithm.
         * Note: No need to create a new array of nodes or edges before passing in the parameters
         */
        updateLayout(): void {
            const state = get();
            const graph = state.getActiveGraphFromStore();

            let newNodes = configureGraphElements(graph.nodes, graph.edges, state.settings.direction, true);

            newNodes = setNodesBackgroundColor(newNodes, state.settings.isApplyColor);

            const nextGraphCache = state.getNewGraphCacheWithUpdatedActiveGraphData({
                nodes: newNodes,
                edges: graph.edges,
                undoStack: graph.undoStack,
                redoStack: graph.redoStack,
            });

            set((current) => ({
                graphCache: nextGraphCache,
                settings: current.settings,
            }));
        },
        onNodesChange(changes: NodeChange<WorkItemNode>[]): void {
            const state = get();
            const graph = state.getActiveGraphFromStore();
            const nextGraphCache = state.getNewGraphCacheWithUpdatedActiveGraphData({
                nodes: applyNodeChanges<WorkItemNode>(changes, graph.nodes),
                edges: graph.edges,
                undoStack: graph.undoStack,
                redoStack: graph.redoStack,
            });
            set({
                graphCache: nextGraphCache,
            });
        },
        onEdgesChange(changes: EdgeChange[]): void {
            const state = get();
            const graph = state.getActiveGraphFromStore();
            const nextGraphCache = state.getNewGraphCacheWithUpdatedActiveGraphData({
                nodes: graph.nodes,
                edges: applyEdgeChanges(changes, graph.edges),
                undoStack: graph.undoStack,
                redoStack: graph.redoStack,
            });
            set({
                graphCache: nextGraphCache,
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
