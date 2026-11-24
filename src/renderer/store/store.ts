import { EdgeChangeset, NodeChangeset, OnNodesChange, OnEdgesChange, XYPosition, InternalNode } from "@xyflow/react";
import { create } from "zustand";
import { v7 as uuidv7 } from "uuid";

import { configureGraphElements, setNodesBackgroundColor } from "@/renderer/utils/configureGraphElements.ts";
import { createNewDataObj, createWorkItemNode, NodeType, type WorkItemNode } from "@/types/workItemNode.ts";
import { Direction } from "@/types/direction.ts";
import { Command } from "./Command.ts";
import { AddNodeCommand } from "./AddNodeCommand.ts";
import { AddConnectedToNodeCommand } from "./AddConnectedToNodeCommand.ts";
import { AddEdgeCommand } from "./AddEdgeCommand.ts";
import { DeleteNodeCommand } from "./DeleteNodeCommand.ts";
import { DeleteNodesCommand } from "./DeleteNodesCommand.ts";
import { UpdateNodeCommand } from "./UpdateNodeCommand.ts";
import { CurrentStatus } from "@/types/currentStatus.ts";
import { SettingsObj } from "@/types/schema.ts";
import { GraphMetadata } from "@/types/schema.ts";
import { type GraphData } from "@/types/graphData.ts";
import { createWorkItemEdge, EdgeType, type WorkItemEdge } from "@/types/workItemEdge.ts";
import { createNewWorkItemRegex } from "../utils/createNewWorkItemRegex.ts";
import { setWorkItemCurrentStatus } from "../utils/setWorkItemCurrentStatus.ts";
import { addAdjacentNodesToDataObj } from "../utils/addAdjacentNodesToDataObj.ts";

export type PlanningAppState = {
    hasUnsavedAppLevelChanges: boolean;
    settings: SettingsObj;

    activeGraphId: string | null;
    graphs: GraphMetadata[];
    graphCache: Map<string, GraphData>;

    nodes: WorkItemNode[];
    edges: WorkItemEdge[];
    undoStack: Command[];
    redoStack: Command[];
    nodeDefaultNameCount: number;

    isAppQuitAlertDialogOpen: boolean;
    isGraphDeleteAlertDialogOpen: boolean;
    isLeftSidebarOpen: boolean;
    isEditingNewGraphTitle: boolean;
    renamingExistingGraphId: string | null;
    isSettingsDrawerOpen: boolean;
    isSearching: boolean;

    getNodeById: (nodeId: string) => WorkItemNode;
    setSettings: (settings: SettingsObj) => void;

    isUnsavedChangesExists: () => boolean;
    setAllUnsavedChangesStatusToFalse: () => void;
    setUnsavedChangesStatusOfActiveGraphAndSettingsToFalse: () => void;

    getActiveGraphFromStore: () => GraphData;
    createNewGraph: (title: string) => void;
    deleteGraph: (graphId: string) => void;
    getGraphTitleById: (graphId: string) => string;
    renameGraph: (graphId: string, newTitle: string) => void;
    switchGraph: (newActiveGraphId: string) => void;
    getNewGraphCacheWithUpdatedActiveGraphData: (graphData: GraphData) => Map<string, GraphData>;
    initializeGraphData: (nodes: WorkItemNode[], edges: WorkItemEdge[]) => void;

    executeCommand: (command: Command) => void;
    undo: () => void;
    redo: () => void;

    updateLayout: () => void;

    updateNodeContent: (node: WorkItemNode, label: string, notes: string, currentStatus: CurrentStatus) => void;
    createTempIsolatedNode: () => void;
    removeTempIsolatedNode: () => void;
    createTempConnectedNodeEdge: (
        sourceNode: InternalNode | WorkItemNode,
        isFromTargetHandle: boolean,
        position: XYPosition,
        isApplyLayout: boolean,
    ) => void;
    removeTempConnectedNodeEdge: () => void;
    addNode: (newNode: WorkItemNode, previouslySelectedNodesId: Set<string>) => void;
    deleteNode: (nodeId: string) => void;
    deleteNodes: (nodeIds: Set<string>) => void;
    addNewEdge: (sourceId: string, targetId: string) => void;
    addConnectedToNode: (
        connectedFromNode: InternalNode | WorkItemNode,
        position: XYPosition,
        isFromTargetHandle: boolean,
        trimmedNodeLabel: string,
        isCreatedByMouseClick: boolean,
    ) => void;
    onNodesChange: OnNodesChange<WorkItemNode>;
    onEdgesChange: OnEdgesChange;
};

export const usePlanningAppStore = create<PlanningAppState>((set, get) => {
    return {
        hasUnsavedAppLevelChanges: false,
        activeGraphId: null,
        graphs: [],
        graphCache: new Map<string, GraphData>(),
        nodes: [],
        edges: [],
        undoStack: [],
        redoStack: [],
        nodeDefaultNameCount: 0,

        settings: {
            // will be overwritten after fetching user preferences from main process
            isApplyColor: false,
            isAutoLayout: false,
            direction: Direction.TB,
        },

        isAppQuitAlertDialogOpen: false,
        isGraphDeleteAlertDialogOpen: false,
        isLeftSidebarOpen: false,
        isEditingNewGraphTitle: false,
        renamingExistingGraphId: null,
        isSettingsDrawerOpen: false,
        isSearching: false,

        getNodeById(nodeId: string): WorkItemNode {
            const node = get().nodes.find((node) => node.id === nodeId);
            if (node === undefined) {
                throw new Error(`ERROR: Unable to find node with id ${nodeId}`);
            }
            return node;
        },
        setSettings(settings: SettingsObj): void {
            const state = get();

            // reposition graph elements according to new settings
            let newNodes = configureGraphElements(state.nodes, state.edges, settings.direction, true);
            newNodes = setNodesBackgroundColor(newNodes, settings.isApplyColor);

            // update zustand store and trigger re-rendering
            set({
                settings: settings,
                nodes: newNodes,
                hasUnsavedAppLevelChanges: true,
            });
        },

        /**
         *
         * @returns True if there are unsaved app level changes OR at least one graph has unsaved changes; false otherwise
         */
        isUnsavedChangesExists(): boolean {
            const state = get();
            return state.hasUnsavedAppLevelChanges || state.graphs.some((graph) => graph.hasUnsavedChanges);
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

            // set hasUnsavedChanges to true so that when user created a new empty graph and then quit app without adding anything to it,
            // the app is able to ask whether user wants to save
            set((state) => ({
                graphs: [...state.graphs, { id: graphId, title: title, hasUnsavedChanges: true, isDeleted: false }],
                graphCache: new Map(state.graphCache).set(graphId, {
                    nodes: [],
                    edges: [],
                    undoStack: [],
                    redoStack: [],
                }),
            }));
        },
        deleteGraph(graphId: string): void {
            const state = get();

            const newGraphs = state.graphs.map((graph) => {
                if (graph.id === graphId) {
                    return {
                        ...graph,
                        hasUnsavedChanges: true,
                        isDeleted: true,
                    };
                } else {
                    return graph;
                }
            });

            const nextGraphCache = new Map<string, GraphData>(state.graphCache);
            nextGraphCache.set(graphId, {
                nodes: [],
                edges: [],
                undoStack: [],
                redoStack: [],
            });

            if (state.activeGraphId === graphId) {
                set({
                    activeGraphId: null, // set activeGraphId to null if deleting currently active graph
                    graphs: newGraphs,
                    graphCache: nextGraphCache,
                    hasUnsavedAppLevelChanges: true,
                });
            } else {
                set({
                    graphs: newGraphs,
                    graphCache: nextGraphCache,
                    hasUnsavedAppLevelChanges: true,
                });
            }
        },
        getGraphTitleById(graphId: string): string {
            const graph = get().graphs.find((currentGraph) => currentGraph.id === graphId && !currentGraph.isDeleted);
            if (graph === undefined) {
                throw new Error(`ERROR occured in getGraphTitleById(). Cannot find graph with the graphId ${graphId}.`);
            }

            return graph.title;
        },
        renameGraph(graphId: string, newTitle: string): void {
            set((state) => ({
                graphs: state.graphs.map((currentGraph) => {
                    if (currentGraph.id === graphId) {
                        return {
                            ...currentGraph,
                            title: newTitle,
                            hasUnsavedChanges: true,
                        };
                    } else {
                        return currentGraph;
                    }
                }),
            }));
        },
        switchGraph(newActiveGraphId: string): void {
            const state = get();
            if (state.activeGraphId === newActiveGraphId) {
                return;
            }

            // copy new active Graph Id's obj to state.activeGraphData
            // obtain new active Graph Id's obj
            let newActiveGraphData: GraphData;
            if (state.graphCache.has(newActiveGraphId)) {
                // if user switched to a graph already in cache,
                // we obtain data from cache
                newActiveGraphData = state.graphCache.get(newActiveGraphId) as GraphData;
            } else {
                // if user switched to a graph not in cache, we initialize everything to empty arrays.
                // This will be overwritten by data fetched from database
                newActiveGraphData = {
                    nodes: [],
                    edges: [],
                    undoStack: [],
                    redoStack: [],
                };
            }

            if (state.activeGraphId !== null) {
                // move current activeGraphData to cache (if current activeGraphId not null)
                const nextGraphCache = new Map<string, GraphData>(state.graphCache);
                nextGraphCache.set(state.activeGraphId, {
                    nodes: state.nodes,
                    edges: state.edges,
                    undoStack: state.undoStack,
                    redoStack: state.redoStack,
                });

                set({
                    activeGraphId: newActiveGraphId,
                    nodes: newActiveGraphData.nodes,
                    edges: newActiveGraphData.edges,
                    undoStack: newActiveGraphData.undoStack,
                    redoStack: newActiveGraphData.redoStack,
                    graphCache: nextGraphCache,
                });
            } else {
                set({
                    activeGraphId: newActiveGraphId,
                    nodes: newActiveGraphData.nodes,
                    edges: newActiveGraphData.edges,
                    undoStack: newActiveGraphData.undoStack,
                    redoStack: newActiveGraphData.redoStack,
                });
            }
        },
        /**
         * This method returns a new graphCache object with updated graph data
         * for the active graph and eveything the same for other graphs
         * @param graphData data of the currently active graph
         * @returns a new graphCache object with updated graph data for the active graph
         * and eveything the same for other graphs
         */
        getNewGraphCacheWithUpdatedActiveGraphData(graphData: GraphData): Map<string, GraphData> {
            const state = get();

            if (state.activeGraphId === null) {
                throw new Error(
                    "ERROR in getNewGraphCacheWithUpdatedActiveGraphData(): None of the graphs in app are currently active.",
                );
            }

            const nextGraphCache = new Map<string, GraphData>(state.graphCache);
            nextGraphCache.set(state.activeGraphId, graphData);
            return nextGraphCache;
        },
        initializeGraphData(nodes: WorkItemNode[], edges: WorkItemEdge[]): void {
            const state = get();

            let newNodes: WorkItemNode[] = configureGraphElements(nodes, edges, state.settings.direction, true);

            newNodes = setNodesBackgroundColor(newNodes, state.settings.isApplyColor);

            set({
                nodes: newNodes,
                edges: edges,
                undoStack: [],
                redoStack: [],
                nodeDefaultNameCount: nodes.filter((node) => {
                    const regexp = createNewWorkItemRegex();
                    return regexp.test(node.data.label);
                }).length,
            });
        },

        executeCommand(command): void {
            const state = get();
            command.doIt(state);

            // FIXME: update CurrentStatus of non-leaf nodes
            addAdjacentNodesToDataObj(state.nodes, state.edges);
            setWorkItemCurrentStatus(state.nodes, state.edges);

            let newNodes = configureGraphElements(
                state.nodes,
                state.edges,
                state.settings.direction,
                state.settings.isAutoLayout,
            );

            newNodes = setNodesBackgroundColor(newNodes, state.settings.isApplyColor);

            // update zustand store and trigger re-rendering
            set((current) => ({
                nodes: newNodes,
                edges: current.edges,
                undoStack: [...current.undoStack, command], // push the command to the undoStack
                redoStack: [], // wipes out redoStack after user performs a new action
                graphs: current.graphs.map((graph) => {
                    if (graph.id === current.activeGraphId) {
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

            if (state.undoStack.length === 0) {
                return;
            }
            const command = state.undoStack[state.undoStack.length - 1];
            command.undo(state);

            addAdjacentNodesToDataObj(state.nodes, state.edges);
            setWorkItemCurrentStatus(state.nodes, state.edges);

            let newNodes = configureGraphElements(
                state.nodes,
                state.edges,
                state.settings.direction,
                state.settings.isAutoLayout,
            );

            newNodes = setNodesBackgroundColor(newNodes, state.settings.isApplyColor);
            set({
                nodes: newNodes,
                edges: state.edges,
                undoStack: state.undoStack.slice(0, -1), // push the command to the undoStack
                redoStack: [...state.redoStack, command], // wipes out redoStack after user performs a new action: nextGraphCache,
            });
        },
        redo(): void {
            const state = get();

            if (state.redoStack.length === 0) {
                return;
            }
            const command = state.redoStack[state.redoStack.length - 1];
            command.doIt(state);

            addAdjacentNodesToDataObj(state.nodes, state.edges);
            setWorkItemCurrentStatus(state.nodes, state.edges);

            let newNodes = configureGraphElements(
                state.nodes,
                state.edges,
                state.settings.direction,
                state.settings.isAutoLayout,
            );
            newNodes = setNodesBackgroundColor(newNodes, state.settings.isApplyColor);

            set({
                nodes: newNodes,
                edges: state.edges,
                undoStack: [...state.undoStack, command],
                redoStack: state.redoStack.slice(0, -1),
            });
        },
        /**
         * Repositions all nodes and edges in the graph by applying the dagre algorithm.
         * Note: No need to create a new array of nodes or edges before passing in the parameters
         */
        updateLayout(): void {
            const state = get();

            let newNodes = configureGraphElements(state.nodes, state.edges, state.settings.direction, true);

            newNodes = setNodesBackgroundColor(newNodes, state.settings.isApplyColor);

            set({
                nodes: newNodes,
                edges: state.edges,
            });
        },
        createTempIsolatedNode(): void {
            const state = get();

            const tempIsolatedNodeId = uuidv7();
            const dataObj = createNewDataObj("dummy", "", CurrentStatus.UNRESOLVED);
            const tempIsolatedNode = createWorkItemNode(
                tempIsolatedNodeId,
                dataObj,
                undefined,
                NodeType.tempIsolatedNode,
            );

            set({
                nodes: [...state.nodes, tempIsolatedNode],
            });
        },
        removeTempIsolatedNode(): void {
            const state = get();
            const newNodes = state.nodes.filter((node) => node.type !== NodeType.tempIsolatedNode);

            set({
                nodes: newNodes,
            });
        },
        createTempConnectedNodeEdge(
            connectingFromNode: InternalNode | WorkItemNode,
            isFromTargetHandle: boolean,
            position: XYPosition,
            isApplyLayout: boolean,
        ): void {
            const state = get();

            const tempConnectedNodeId = uuidv7();
            const dataObj = createNewDataObj("dummy", "", CurrentStatus.UNRESOLVED);
            const tempConnectedNode = createWorkItemNode(
                tempConnectedNodeId,
                dataObj,
                position,
                NodeType.tempConnectedNode,
            );
            state.nodes.push(tempConnectedNode);

            let newEdge: WorkItemEdge;
            const newEdgeId = uuidv7();
            if (isFromTargetHandle) {
                newEdge = createWorkItemEdge(newEdgeId, tempConnectedNode.id, connectingFromNode.id, EdgeType.tempEdge);
            } else {
                newEdge = createWorkItemEdge(newEdgeId, connectingFromNode.id, tempConnectedNode.id, EdgeType.tempEdge);
            }
            const newEdges = [...state.edges, newEdge];

            let newNodes = configureGraphElements(state.nodes, newEdges, state.settings.direction, isApplyLayout);
            newNodes = setNodesBackgroundColor(newNodes, state.settings.isApplyColor);

            set({
                nodes: newNodes,
                edges: newEdges,
            });
        },
        removeTempConnectedNodeEdge(): void {
            const state = get();
            const newNodes = state.nodes.filter((node) => node.type !== NodeType.tempConnectedNode);
            const newEdges = state.edges.filter((edge) => {
                if (edge.data === undefined) {
                    throw new Error("ERROR in removeTempConnectedNodeEdge() in store.ts: edge.data === undefined");
                }
                return edge.data.type !== EdgeType.tempEdge;
            });

            set({
                nodes: newNodes,
                edges: newEdges,
            });
        },
        addNode(newNode: WorkItemNode, previouslySelectedNodesId: Set<string>): void {
            get().executeCommand(new AddNodeCommand(newNode, previouslySelectedNodesId));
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
        addConnectedToNode(
            connectedFromNode: InternalNode | WorkItemNode,
            position: XYPosition,
            isFromTargetHandle: boolean,
            trimmedNodeLabel: string,
            isCreatedByMouseClick: boolean,
        ): void {
            get().executeCommand(
                new AddConnectedToNodeCommand(
                    connectedFromNode,
                    position,
                    isFromTargetHandle,
                    trimmedNodeLabel,
                    isCreatedByMouseClick,
                    get().nodes,
                ),
            );
        },

        onNodesChange(changes: NodeChangeset<WorkItemNode>[]): void {
            set({
                nodes: changes.applyTo(get().nodes),
            });
        },
        onEdgesChange(changes: EdgeChangeset<WorkItemEdge>[]): void {
            set({
                edges: changes.applyTo(get().edges),
            });
        },
    };
});
