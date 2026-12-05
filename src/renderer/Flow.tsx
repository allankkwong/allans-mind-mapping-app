import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import {
    Background,
    ReactFlow,
    ConnectionLineType,
    useReactFlow,
    useReactFlowStoreApi,
    NodeOrigin,
    NodeProps,
    InternalNode,
    Connection,
    type OnConnectStartParams,
    XYPosition,
} from "@xyflow/react";
import { useShallow } from "zustand/react/shallow";
import { toast } from "@/components/ui/toast";
import { useHotkeys } from "react-hotkeys-hook";

import { WorkItemContextMenu } from "./WorkItemContextMenu.tsx";
import { WorkItemDialog } from "./WorkItemDialog.tsx";
import { AddNodeButton } from "./AddNodeButton.tsx";
import { usePlanningAppStore, type PlanningAppState } from "./store/planningAppStore.ts";
import { type WorkItemNode, NodeType } from "@/types/workItemNode.ts";
import { useSaveDataContext } from "./saveDataContext.ts";
import { Key } from "@/types/key.ts";
import { minBy } from "./utils/minBy.ts";
import { maxBy } from "./utils/maxBy.ts";
import { medianBy } from "./utils/medianBy.ts";
import {
    getUpdatedNodesAfterArrowKeyPressUpDown,
    getUpdatedNodesAfterArrowKeyPressLeftRight,
} from "./utils/getUpdatedNodesAfterArrowKeyPress.ts";
import { handleClearTimer } from "./utils/handleClearTimer.ts";
import { TempConnectedNode } from "./TempConnectedNode.tsx";
import { CreateNewConnectedNodeContext } from "./createNewConnectedNodeContext.ts";
import { Scope } from "@/types/scope.ts";
import { getSelectedNode } from "./utils/getSelectedNode.ts";
import { CreateNewIsolatedNodeContext } from "./createNewIsolatedNodeContext.ts";
import { TempIsolatedNode } from "./TempIsolatedNode.tsx";
import { getColorMode } from "./utils/getColorMode.ts";

function selector(state: PlanningAppState) {
    return {
        nodes: state.nodes,
        edges: state.edges,
        onNodesChange: state.onNodesChange,
        onEdgesChange: state.onEdgesChange,
        settings: state.settings,
    };
}

// export const dagreGraph = new dagre.graphlib.Graph().setDefaultEdgeLabel(() => ({}));
const NODE_ORIGIN: NodeOrigin = [0.5, 0.5];

const nodeTypes: Record<Exclude<NodeType, NodeType.default>, (nodeProps: NodeProps) => React.JSX.Element> = {
    tempConnectedNode: TempConnectedNode,
    tempIsolatedNode: TempIsolatedNode,
} as const;

type FlowProps = {
    graphId: string;
};

export function Flow({ graphId }: FlowProps) {
    // State for controlling the dialog's open or close state
    const [isDialogOpen, setDialogOpen] = useState<boolean>(false);
    const [doubleClickedNode, setDoubleClickedNode] = useState<WorkItemNode | null>(null);

    // --------------------------------------------------------------------------------------------------
    const [isNodeContextMenuOpen, setNodeContextMenuOpen] = useState<boolean>(false);
    const [rightClickedNode, setRightClickedNode] = useState<WorkItemNode | null>(null);
    const [event, setEvent] = useState<React.MouseEvent | null>(null);
    const paneRef = useRef<HTMLDivElement>(null);

    // --------------------------------------------------------------------------------------------------
    const store = useReactFlowStoreApi();

    // --------------------------------------------------------------------------------------------------
    const { nodes, edges, onNodesChange, onEdgesChange, settings } = usePlanningAppStore(useShallow(selector));

    // --------------------------------------------------------------------------------------------------
    const { screenToFlowPosition } = useReactFlow();
    const connectingNodeIdRef = useRef<string>(null);
    const isFromTargetHandleRef = useRef<boolean>(null);
    const connectingToNodePositionRef = useRef<XYPosition>(null);
    const isCreatedByMouseClickRef = useRef<boolean>(null);

    // --------------------------------------------------------------------------------------------------
    const addNodeButtonRef = useRef<HTMLButtonElement>(null);
    const selectedNodesIdRef = useRef<Set<string>>(null);

    // --------------------------------------------------------------------------------------------------
    const pressedArrowKeysRef = useRef(new Set<Key>());
    const timerIdRef = useRef<ReturnType<typeof setTimeout>>(null);
    const SHORTCUT_DELAY = 25;

    // --------------------------------------------------------------------------------------------------
    // Save current nodes and edges state to database
    const mutateAsync = useSaveDataContext();

    /**
     * Saves changes to the currently opened graph, as well as app level changes such as settings
     */
    async function handlePressCtrlS() {
        const state = usePlanningAppStore.getState();
        const graphTitle = state.getGraphTitleById(graphId);

        // send the current state to the main process for saving to the database
        try {
            await mutateAsync({
                savedGraphData: [
                    { graphId: graphId, newGraphTitle: graphTitle, newNodes: nodes, newEdges: edges, isDeleted: false },
                ],
                newSettingsObj: state.settings,
            });
            state.setUnsavedChangesStatusOfActiveGraphAndSettingsToFalse();
            toast.add({
                description: `All changes to ${graphTitle} are successfully saved.`,
            });
        } catch (e) {
            console.error(e);
            const description = e instanceof Error ? `${e.name}: ${e.message}` : String(e);
            toast.add({
                type: "error",
                description: description,
                priority: "high",
            });
        }
    }
    useHotkeys("mod+s", handlePressCtrlS, {
        scopes: Scope.Graph,
        preventDefault: true, // Prevent the browser's default "Save Page" dialog from opening
    });

    // --------------------------------------------------------------------------------------------------
    function handlePressDeleteKey() {
        // TODO: after delete, select which node??? sibling?
        const state = usePlanningAppStore.getState();

        const nodes = state.nodes;
        const nodeIdSet = new Set<string>();
        for (const node of nodes) {
            if (node.selected) {
                nodeIdSet.add(node.id);
            }
        }

        const edges = state.edges;
        const edgeIdSet = new Set<string>();
        for (const edge of edges) {
            if (edge.selected) {
                edgeIdSet.add(edge.id);
            }
        }

        if (nodeIdSet.size === 0 && edgeIdSet.size === 0) {
            return;
        }
        state.deleteNodesEdges(nodeIdSet, edgeIdSet);
    }
    useHotkeys(Key.Delete, handlePressDeleteKey, { scopes: Scope.Graph });

    // --------------------------------------------------------------------------------------------------
    useHotkeys("mod+y, mod+shift+z", usePlanningAppStore.getState().redo, { scopes: Scope.Graph });
    useHotkeys("mod+z", usePlanningAppStore.getState().undo, { scopes: Scope.Graph });

    // --------------------------------------------------------------------------------------------------
    function handlePressF5Key() {
        usePlanningAppStore.getState().updateLayout();
    }
    useHotkeys(Key.F5, handlePressF5Key, { scopes: Scope.Graph });

    // --------------------------------------------------------------------------------------------------
    function handleLocalSearch() {
        usePlanningAppStore.setState({
            isSearching: true,
            isCtrlK: false,
        });
    }
    useHotkeys("mod+f", handleLocalSearch, { scopes: Scope.Graph });

    // --------------------------------------------------------------------------------------------------
    /**
     * This event handler is called when user double clicked on a node.
     * This will open a dialog which allows user to edit the node.
     */
    function handleNodeDoubleClick(_: React.MouseEvent, node: WorkItemNode) {
        handleOpenDialog(node);
    }

    function handleOpenDialog(node: WorkItemNode) {
        if (node.type !== NodeType.default) {
            return;
        }

        setDoubleClickedNode(node);
        setDialogOpen(true);
    }

    function handlePressEnterKey() {
        const nodes = usePlanningAppStore.getState().nodes;
        const selectedNode = getSelectedNode(nodes, "edit a node");

        if (selectedNode === null) {
            return;
        }

        if (selectedNode.type !== NodeType.default) {
            return;
        }

        // 2. If only one node selected, then open dialog to allow user to edit the node
        handleOpenDialog(selectedNode);
    }
    useHotkeys(Key.Enter, handlePressEnterKey, { scopes: Scope.Graph });

    // --------------------------------------------------------------------------------------------------
    const handleClickOutsideReactFlow = useEffectEvent((e: MouseEvent) => {
        if (!(e.target instanceof Element)) {
            return;
        }

        if (!e.target.closest(".react-flow")) {
            usePlanningAppStore.setState({
                nodes: usePlanningAppStore.getState().nodes.map((node) => ({
                    ...node,
                    selected: false,
                })),
            });
        }
    });

    // --------------------------------------------------------------------------------------------------
    /**
     * Creates parent node of the currently selected node.
     * Only works if exactly one node is selected. Otherwise a warning will be displayed to the user instead.
     */
    function handlePressCtrlArrowUp(): void {
        const nodes = usePlanningAppStore.getState().nodes;
        const selectedNode = getSelectedNode(nodes, "create a new node from a selected node");
        if (selectedNode === null) {
            return;
        }

        connectingNodeIdRef.current = selectedNode.id;
        isFromTargetHandleRef.current = true;
        connectingToNodePositionRef.current = { x: 0, y: 0 };
        isCreatedByMouseClickRef.current = false;

        usePlanningAppStore
            .getState()
            .createTempConnectedNodeEdge(
                selectedNode,
                isFromTargetHandleRef.current,
                connectingToNodePositionRef.current,
                true,
            );
    }
    useHotkeys(`mod+${Key.ArrowUp}`, handlePressCtrlArrowUp, { scopes: Scope.Graph });

    /**
     * Creates child node of the currently selected node.
     * Only works if exactly one node is selected. Otherwise a warning will be displayed to the user instead.
     */
    function handlePressCtrlArrowDown() {
        const nodes = usePlanningAppStore.getState().nodes;
        const selectedNode = getSelectedNode(nodes, "create a new node from a selected node");
        if (selectedNode === null) {
            return;
        }

        connectingNodeIdRef.current = selectedNode.id;
        isFromTargetHandleRef.current = false;
        connectingToNodePositionRef.current = { x: 0, y: 0 };
        isCreatedByMouseClickRef.current = false;

        usePlanningAppStore
            .getState()
            .createTempConnectedNodeEdge(
                selectedNode,
                isFromTargetHandleRef.current,
                connectingToNodePositionRef.current,
                true,
            );
    }
    useHotkeys(`mod+${Key.ArrowDown}`, handlePressCtrlArrowDown, { scopes: Scope.Graph });

    // --------------------------------------------------------------------------------------------------
    // The code below handle the case when user drags from a source node's handler
    // then drops at pane. This creates a new child node with a new edge connecting the two nodes

    /**
     * Checks if at least one handle is within the hit range of being connected to by an edge
     * (i.e.: would be connecting to that handle if the user drops the cursor at this position)
     * @returns true if at least one handle is within the hit range of being connected to by an edge;
     * false otherwise
     */
    function isWithinHandleHitRange(): boolean {
        // if at least one handle has the CSS class ".react-flow__handle.connectingto",
        // then document.querySelector returns the Handle element.
        // Otherwise, it returns null
        const connectingToHandle: Element | null = document.querySelector(".react-flow__handle.connectingto");
        return connectingToHandle !== null;
    }

    /**
     * Calculate the XYPosition of the node we will connect to
     * @param event event object passed from the onConnectEnd event
     * @param connectingFromNode The node which the user started the connection from
     * @returns XYPosition of the node we will connect to
     */
    function getConnectingToNodePosition(
        event: MouseEvent | TouchEvent,
        connectingFromNode?: InternalNode,
    ): XYPosition | null {
        // In React Flow, domNode is a reference to the HTML DOM element that serves as the root container of the React Flow instance.
        const { domNode } = store.optionsStore.getState();

        if (
            !domNode ||
            // we need to check if these properites exist, because when a node is not initialized yet,
            // it doesn't have a positionAbsolute nor a width or height
            !connectingFromNode?.internals.positionAbsolute ||
            !connectingFromNode?.measured.width ||
            !connectingFromNode?.measured.height
        ) {
            return null;
        }

        // we need to remove the wrapper bounds, in order to get the correct mouse position
        const panePosition = screenToFlowPosition({
            x: "clientX" in event ? event.clientX : event.touches[0].clientX,
            y: "clientY" in event ? event.clientY : event.touches[0].clientY,
        });

        return {
            x: panePosition.x,
            y: panePosition.y,
        };
    }

    function handleConnectStart(event: MouseEvent | TouchEvent, params: OnConnectStartParams): void {
        // if connectionStart handle is a target handle (top/left), then point from child to parent
        // else: point from parent to child (current way)
        // remember whether the connection started from a target handle
        isFromTargetHandleRef.current = params.handleType === "target";

        // we need to remember where the connection started so we can add the new node to the correct parent on connect end
        connectingNodeIdRef.current = params.nodeId;
    }

    function handleConnectEnd(event: MouseEvent | TouchEvent): void {
        const { nodeLookup } = store.nodesStore.getState();
        const targetIsPane = (event.target as Element).classList.contains("react-flow__pane");
        const node = (event.target as Element).closest(".react-flow__node");

        if (node) {
            node.querySelector("input")?.focus({ preventScroll: true });
        } else if (targetIsPane && connectingNodeIdRef.current) {
            // the node user started dragging from
            const connectingFromNode = nodeLookup.get(connectingNodeIdRef.current);
            if (connectingFromNode !== undefined) {
                const connectingToNodePosition = getConnectingToNodePosition(event, connectingFromNode);

                if (connectingToNodePosition === null) {
                    return;
                }

                if (isWithinHandleHitRange()) {
                    // check whether mouse drop position is within the hitting range of a node's handle
                    // if so, then do nothing (and let the edge connect to node)
                    return;
                }

                connectingToNodePositionRef.current = connectingToNodePosition;
                isCreatedByMouseClickRef.current = true;

                if (isFromTargetHandleRef.current !== null) {
                    usePlanningAppStore
                        .getState()
                        .createTempConnectedNodeEdge(
                            connectingFromNode,
                            isFromTargetHandleRef.current,
                            connectingToNodePosition,
                            false,
                        );
                }
            }
        }
    }

    // --------------------------------------------------------------------------------------------------

    function handleArrowKeyDown(e: KeyboardEvent) {
        /**
         * Different modes:
         * 1. Move to parents:
         *      - Move to the only parent/middle parent: up
         *      - Move to leftmost parent: left + up
         *      - Move to rightmost parent: right + up
         * 2. Move to children:
         *      - Move to the only child/middle child: down
         *      - Move to leftmost child: left + down
         *      - Move to rightmost child: right + down
         * 3. Move to sibling:
         *      - Move by 1 sibling: left/right
         *      - TODO: Move to the leftmost/rightmost sibling: ctrl + left/right
         */
        // TODO: consider the following options:
        // TODO: 1. replacing node.selected with focus???
        // TODO: 2. apply styling of focus to nodes that are "node.selected" (thicker, easier to read)

        const isArrowKey =
            e.key === Key.ArrowUp || e.key === Key.ArrowDown || e.key === Key.ArrowLeft || e.key === Key.ArrowRight;

        if (!isArrowKey || e.ctrlKey || e.metaKey) {
            return;
        }
        pressedArrowKeysRef.current.add(e.key);

        if (pressedArrowKeysRef.current.has(Key.ArrowUp) && pressedArrowKeysRef.current.has(Key.ArrowLeft)) {
            handleClearTimer(timerIdRef, Key.ArrowUp, Key.ArrowLeft);

            // Perform action
            const newNodes = getUpdatedNodesAfterArrowKeyPressUpDown(minBy, Key.ArrowUp);
            if (newNodes === null) {
                return;
            }
            usePlanningAppStore.setState({
                nodes: newNodes,
            });
        } else if (pressedArrowKeysRef.current.has(Key.ArrowUp) && pressedArrowKeysRef.current.has(Key.ArrowRight)) {
            handleClearTimer(timerIdRef, Key.ArrowUp, Key.ArrowRight);

            const newNodes = getUpdatedNodesAfterArrowKeyPressUpDown(maxBy, Key.ArrowUp);
            if (newNodes === null) {
                return;
            }
            usePlanningAppStore.setState({
                nodes: newNodes,
            });
        } else if (pressedArrowKeysRef.current.has(Key.ArrowDown) && pressedArrowKeysRef.current.has(Key.ArrowLeft)) {
            handleClearTimer(timerIdRef, Key.ArrowDown, Key.ArrowLeft);

            // Perform action
            const newNodes = getUpdatedNodesAfterArrowKeyPressUpDown(minBy, Key.ArrowDown);
            if (newNodes === null) {
                return;
            }
            usePlanningAppStore.setState({
                nodes: newNodes,
            });
        } else if (pressedArrowKeysRef.current.has(Key.ArrowDown) && pressedArrowKeysRef.current.has(Key.ArrowRight)) {
            handleClearTimer(timerIdRef, Key.ArrowDown, Key.ArrowRight);

            const newNodes = getUpdatedNodesAfterArrowKeyPressUpDown(maxBy, Key.ArrowDown);
            if (newNodes === null) {
                return;
            }
            usePlanningAppStore.setState({
                nodes: newNodes,
            });
        } else if (e.key === Key.ArrowUp && !e.repeat) {
            timerIdRef.current = setTimeout(() => {
                // Perform action
                const newNodes = getUpdatedNodesAfterArrowKeyPressUpDown(medianBy, Key.ArrowUp);
                if (newNodes === null) {
                    return;
                }
                usePlanningAppStore.setState({
                    nodes: newNodes,
                });
                timerIdRef.current = null;
            }, SHORTCUT_DELAY);
        } else if (e.key === Key.ArrowDown && !e.repeat) {
            timerIdRef.current = setTimeout(() => {
                // Perform action
                const newNodes = getUpdatedNodesAfterArrowKeyPressUpDown(medianBy, Key.ArrowDown);
                if (newNodes === null) {
                    return;
                }
                usePlanningAppStore.setState({
                    nodes: newNodes,
                });
                timerIdRef.current = null;
            }, SHORTCUT_DELAY);
        } else if (e.key === Key.ArrowLeft && !e.repeat) {
            timerIdRef.current = setTimeout(() => {
                // Perform action
                const newNodes = getUpdatedNodesAfterArrowKeyPressLeftRight(Key.ArrowLeft);
                if (newNodes === null) {
                    return;
                }
                usePlanningAppStore.setState({
                    nodes: newNodes,
                });
                timerIdRef.current = null;
            }, SHORTCUT_DELAY);
        } else if (e.key === Key.ArrowRight && !e.repeat) {
            timerIdRef.current = setTimeout(() => {
                // Perform action
                const newNodes = getUpdatedNodesAfterArrowKeyPressLeftRight(Key.ArrowRight);
                if (newNodes === null) {
                    return;
                }
                usePlanningAppStore.setState({
                    nodes: newNodes,
                });
                timerIdRef.current = null;
            }, SHORTCUT_DELAY);
        }
    }

    const arrowKeys: string = [Key.ArrowUp, Key.ArrowDown, Key.ArrowLeft, Key.ArrowRight].join(", ");
    useHotkeys(arrowKeys, handleArrowKeyDown, {
        scopes: Scope.Graph,
    });

    function handleArrowKeyUp(e: KeyboardEvent) {
        if (e.key === Key.ArrowUp || e.key === Key.ArrowDown || e.key === Key.ArrowLeft || e.key === Key.ArrowRight) {
            pressedArrowKeysRef.current.delete(e.key);
        }
    }
    useHotkeys(arrowKeys, handleArrowKeyUp, {
        scopes: Scope.Graph,
        keyup: true,
        keydown: false,
    });

    const handleWindowBlur = useEffectEvent(() => {
        pressedArrowKeysRef.current.clear();
        if (timerIdRef.current !== null) {
            clearTimeout(timerIdRef.current);
            timerIdRef.current = null;
        }
    });

    // --------------------------------------------------------------------------------------------------
    useEffect(() => {
        const controller = new AbortController();
        const options = { signal: controller.signal };
        window.addEventListener("blur", handleWindowBlur, options);
        window.addEventListener("click", handleClickOutsideReactFlow, options);

        return () => {
            controller.abort();
            if (timerIdRef.current !== null) {
                clearTimeout(timerIdRef.current);
            }
        };
    }, []);

    // --------------------------------------------------------------------------------------------------
    const isTempNodeExists = nodes.find((node) => node.type !== NodeType.default) !== undefined;
    const selectedNodeId = nodes.find((node) => {
        const selected = node.selected === undefined ? false : node.selected;
        const hidden = node.hidden === undefined ? false : node.hidden;
        return selected && !hidden;
    })?.id;

    /**
     * Whenever user selects a node, this function sets focus to that newly selected node,
     * but only when there are no tempIsolatedNode or tempConnectedNode on the graph.
     * When there is a tempNode on the graph, focus is set to it's <input> field.
     *
     * Purpose: To avoid confusion when user selected one node using arrow keys but focus remains on a different node.
     */
    useLayoutEffect(() => {
        const pane = paneRef.current;
        if (pane === null) {
            throw new Error("ERROR in useLayoutEffect in Flow.tsx: paneRef.current === null");
        }

        if (isTempNodeExists) {
            // if a tempIsolatedNode or tempConnectedNode is on the graph, we want focus to
            // remain on its <input> field instead
            return;
        }

        if (selectedNodeId === undefined) {
            // if none of the nodes are selected, do nothing
            return;
        }

        // We added CSS classes "react-flow__node react-flow__node-default" to the inner div of TempIsolatedNode
        // and TempConnectedNode, in order for them to receive the same styling as default React Flow nodes.
        // To avoid selecting such elements, we added CSS attribute [data-customnode] to indicate that it is part of a custom node,
        // so that we can use the :not() CSS pseudo-class to exclude all elements with attribute [data-customnode]
        const selectedElement = pane.querySelector(
            `.react-flow__node:not([data-customnode])[data-id="${selectedNodeId}"]`,
        );

        const observer = new MutationObserver((_: MutationRecord[], observer: MutationObserver) => {
            const selectedElement = pane.querySelector(
                `.react-flow__node:not([data-customnode])[data-id="${selectedNodeId}"]`,
            );
            if (selectedElement === null) {
                return;
            }
            if (!(selectedElement instanceof HTMLElement)) {
                throw new Error(
                    `ERROR in useLayoutEffect in Flow.tsx: selectedElement ${selectedElement} is not a HTMLElement`,
                );
            }
            selectedElement.focus();
            observer.disconnect();
        });

        if (selectedElement === null) {
            // if the selectedNode has NOT YET been rendered on screen, start observing
            observer.observe(pane, { childList: true, subtree: true });
        } else {
            // if already rendered on screen, set focus
            if (!(selectedElement instanceof HTMLElement)) {
                throw new Error(
                    `ERROR in useLayoutEffect in Flow.tsx: selectedElement ${selectedElement} is not a HTMLElement`,
                );
            }
            selectedElement.focus();
        }

        return () => observer.disconnect();
    }, [isTempNodeExists, selectedNodeId]);

    // --------------------------------------------------------------------------------------------------
    /**
     * This event handler is called when user drags from a source node's handler then drops at another node's handler
     * This connects two nodes together with a newly created edge
     * @param connection an object containing the source node's ID and target node's ID
     */
    function handleOnConnect(connection: Connection) {
        usePlanningAppStore.getState().addNewEdge(connection.source, connection.target);
    }

    // --------------------------------------------------------------------------------------------------

    /**
     * This event handler gets called when the user right clicks on a node
     * This displays a context menu which allows user to perform certain actions on a node
     * @param e Event object
     * @param node The node user right clicked on
     */
    function handleOnNodeContextMenu(e: React.MouseEvent, node: WorkItemNode): void {
        // Prevent native context menu from showing
        e.preventDefault();

        if (node.type !== NodeType.default) {
            return;
        }

        setNodeContextMenuOpen(true);
        setRightClickedNode(node);
        setEvent(e);
    }

    function handleAddIsolatedNode(isCreatedByMouseClick: boolean) {
        isCreatedByMouseClickRef.current = isCreatedByMouseClick;

        const nodes = usePlanningAppStore.getState().nodes;
        const selectedNodesSet = new Set<string>();
        for (const node of nodes) {
            if (node.selected) {
                selectedNodesSet.add(node.id);
            }
        }
        selectedNodesIdRef.current = selectedNodesSet;

        usePlanningAppStore.getState().createTempIsolatedNode();
    }
    useHotkeys("mod+i", () => handleAddIsolatedNode(false), { scopes: Scope.Graph });

    return (
        <CreateNewIsolatedNodeContext.Provider
            value={{ isCreatedByMouseClickRef, selectedNodesIdRef, addNodeButtonRef }}
        >
            <CreateNewConnectedNodeContext.Provider
                value={{
                    connectingNodeIdRef,
                    isFromTargetHandleRef,
                    connectingToNodePositionRef,
                    isCreatedByMouseClickRef,
                }}
            >
                <div className="h-dvh w-dvw">
                    <ReactFlow
                        ref={paneRef}
                        nodes={nodes}
                        edges={edges}
                        nodeTypes={nodeTypes}
                        deleteKeyCode={[]}
                        onNodesChange={onNodesChange}
                        onEdgesChange={onEdgesChange}
                        onNodeDoubleClick={handleNodeDoubleClick}
                        onConnectStart={handleConnectStart}
                        onConnectEnd={handleConnectEnd}
                        onConnect={handleOnConnect}
                        onNodeContextMenu={handleOnNodeContextMenu}
                        nodeOrigin={NODE_ORIGIN}
                        connectionLineType={ConnectionLineType.SmoothStep}
                        fitView
                        forceColorMode={getColorMode(settings.isDarkMode)}
                        disableKeyboardA11y={true}
                    >
                        <Background />
                    </ReactFlow>
                </div>
                <WorkItemContextMenu
                    isNodeContextMenuOpen={isNodeContextMenuOpen}
                    rightClickedNode={rightClickedNode}
                    event={event}
                    paneRef={paneRef}
                    setNodeContextMenuOpen={setNodeContextMenuOpen}
                    setRightClickedNode={setRightClickedNode}
                    setEvent={setEvent}
                />
                <WorkItemDialog
                    isDialogOpen={isDialogOpen}
                    doubleClickedNode={doubleClickedNode}
                    setDialogOpen={setDialogOpen}
                    setDoubleClickedNode={setDoubleClickedNode}
                />
                <AddNodeButton
                    handleAddIsolatedNode={() => handleAddIsolatedNode(true)}
                    addNodeButtonRef={addNodeButtonRef}
                />
            </CreateNewConnectedNodeContext.Provider>
        </CreateNewIsolatedNodeContext.Provider>
    );
}
