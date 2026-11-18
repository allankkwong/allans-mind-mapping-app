import { useEffect, useEffectEvent, useRef, useState } from "react";
import {
    Background,
    ReactFlow,
    ConnectionLineType,
    useReactFlow,
    useReactFlowStoreApi,
    NodeOrigin,
    InternalNode,
    Connection,
    type OnConnectStartParams,
    XYPosition,
} from "@xyflow/react";
import dagre from "@dagrejs/dagre";
import { useShallow } from "zustand/react/shallow";
import { toast } from "@/components/ui/toast";
import { useHotkeys, useHotkeysContext } from "react-hotkeys-hook";

import { WorkItemContextMenu } from "./WorkItemContextMenu.tsx";
import { WorkItemDialog } from "./WorkItemDialog.tsx";
import { AddNodeButton } from "./AddNodeButton.tsx";
import { usePlanningAppStore, type PlanningAppState } from "./store/store.ts";
import type { WorkItemNode } from "@/types/workItemNode.ts";
import { useSaveDataContext } from "./saveDataContext.ts";
import { addAdjacentNodesToDataObj } from "./utils/addAdjacentNodesToDataObj.ts";
import { safeStringify } from "./utils/safeStringify.ts";
import { Key } from "@/types/key.ts";
import { minBy } from "./utils/minBy.ts";
import { maxBy } from "./utils/maxBy.ts";
import { medianBy } from "./utils/medianBy.ts";
import {
    getUpdatedNodesAfterArrowKeyPressUpDown,
    getUpdatedNodesAfterArrowKeyPressLeftRight,
} from "./utils/getUpdatedNodesAfterArrowKeyPress.ts";
import { handleClearTimer } from "./utils/handleClearTimer.ts";
import { useSettingsDrawerContext } from "./settingsDrawerContext.ts";
import { TempNode } from "./TempNode.tsx";
import { CreateNewNodeContext } from "./createNewNodeContext.ts";
import { Scope } from "@/types/scope.ts";

function selector(state: PlanningAppState) {
    return {
        nodes: state.nodes,
        edges: state.edges,
        onNodesChange: state.onNodesChange,
        onEdgesChange: state.onEdgesChange,
    };
}

export const dagreGraph = new dagre.graphlib.Graph().setDefaultEdgeLabel(() => ({}));
const NODE_ORIGIN: NodeOrigin = [0.5, 0.5];

const nodeTypes = {
    tempNode: TempNode,
};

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
    const { nodes, edges, onNodesChange, onEdgesChange } = usePlanningAppStore(useShallow(selector));

    // --------------------------------------------------------------------------------------------------
    // Save current nodes and edges state to database
    const mutateAsync = useSaveDataContext();

    const handlePressCtrlS = useEffectEvent(async (e: KeyboardEvent) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
            // Prevent the browser's default "Save Page" dialog from opening
            e.preventDefault();

            const state = usePlanningAppStore.getState();
            const graphTitle = state.getGraphTitleById(graphId);

            // send the current state to the main process for saving to the database
            try {
                await mutateAsync({
                    graphData: [{ graphId: graphId, newGraphTitle: graphTitle, newNodes: nodes, newEdges: edges }],
                    newSettingsObj: state.settings,
                });
                state.setUnsavedChangesStatusOfActiveGraphAndSettingsToFalse();
                toast.add({
                    description: `All changes to ${graphTitle} are successfully saved.`,
                });
            } catch (e) {
                console.error(e);
                toast.add({
                    type: "error",
                    description: `${e.name}: ${e.message}`,
                    priority: "high",
                });
            }
        }
    });

    // --------------------------------------------------------------------------------------------------
    const handlePressDeleteKey = useEffectEvent((e: KeyboardEvent) => {
        if (e.key === "Delete") {
            const state = usePlanningAppStore.getState();

            const nodes = state.nodes;
            const nodeIdSet = new Set<string>();
            for (const node of nodes) {
                if (node.selected) {
                    nodeIdSet.add(node.id);
                }
            }

            if (nodeIdSet.size === 0) {
                return;
            }
            state.deleteNodes(nodeIdSet);
        }
    });

    // --------------------------------------------------------------------------------------------------
    const handleUndoRedo = useEffectEvent((e: KeyboardEvent) => {
        if (e.ctrlKey || e.metaKey) {
            if (e.key.toLowerCase() === "y" || (e.shiftKey && e.key.toLowerCase() === "z")) {
                // User presses "Ctrl + Y" or "Ctrl + Shift + Z"
                e.preventDefault();
                usePlanningAppStore.getState().redo();
            } else if (e.key.toLowerCase() === "z") {
                // User presses "Ctrl + Z"
                e.preventDefault();
                usePlanningAppStore.getState().undo();
            }
        }
    });

    // --------------------------------------------------------------------------------------------------
    const handlePressF5Key = useEffectEvent((e: KeyboardEvent) => {
        if (e.key === Key.F5) {
            e.preventDefault();
            usePlanningAppStore.getState().updateLayout();
        }
    });

    // --------------------------------------------------------------------------------------------------
    const handleLocalSearch = useEffectEvent((e: KeyboardEvent) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f") {
            /**
             * TODO: implement LOCAL search nodes functionality
             *
             * 1. user presses Ctrl-F
             *      - gets into searching mode:
             *          - display matching nodes in a menu
             *              - use a debounce delay of 200–300 ms
             *          - highlight matching nodes on screen (grey out other nodes)
             * 2. user press up/down arrow to select
             * 3. When user focuses on a node: highlight that node in more "catching" colour
             * 4. User hits enter:
             *      - that node gets "selected" state. All other nodes lose selected state
             *      - Quit searching mode:
             *          - remove menu which displays matching nodes on screen
             *          - stop highlight matching nodes on screen (grey out other nodes)
             */
        }
    });

    const pressedArrowKeysRef = useRef(new Set<Key>());
    const timerIdRef = useRef<ReturnType<typeof setTimeout>>(null);
    const SHORTCUT_DELAY = 100;

    const handleArrowKeyDown = useEffectEvent((e: KeyboardEvent) => {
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
        const isArrowKey =
            e.key === Key.ArrowUp || e.key === Key.ArrowDown || e.key === Key.ArrowLeft || e.key === Key.ArrowRight;

        if (!isArrowKey || e.ctrlKey) {
            return;
        }
        e.preventDefault();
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
        } else if (e.key === Key.ArrowUp && !e.repeat) {
            timerIdRef.current = setTimeout(() => {
                // // Perform action
                const newNodes = getUpdatedNodesAfterArrowKeyPressUpDown(medianBy, Key.ArrowUp);
                if (newNodes === null) {
                    return;
                }
                usePlanningAppStore.setState({
                    nodes: newNodes,
                });
                timerIdRef.current = null;
            }, SHORTCUT_DELAY);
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
        } else if (e.key === Key.ArrowDown && !e.repeat) {
            timerIdRef.current = setTimeout(() => {
                // // Perform action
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
    });

    const handleArrowKeyUp = useEffectEvent((e: KeyboardEvent) => {
        if (e.key === Key.ArrowUp || e.key === Key.ArrowDown || e.key === Key.ArrowLeft || e.key === Key.ArrowRight) {
            pressedArrowKeysRef.current.delete(e.key);
        }
    });

    const handleWindowBlur = useEffectEvent(() => {
        pressedArrowKeysRef.current.clear();
        if (timerIdRef.current !== null) {
            clearTimeout(timerIdRef.current);
            timerIdRef.current = null;
        }
    });

    // --------------------------------------------------------------------------------------------------
    /**
     * This event handler is called when user double clicked on a node.
     * This will open a dialog which allows user to edit the node.
     */
    function handleNodeDoubleClick(_: React.MouseEvent, node: WorkItemNode) {
        handleOpenDialog(node);
    }

    function handleOpenDialog(node: WorkItemNode) {
        // disable Graph scope to avoid triggering event listener of Flow.tsx when hitting Enter key
        disableScope(Scope.Graph); // TODO: consider disabling all activeScopes, notjust Graph

        setDoubleClickedNode(node);
        setDialogOpen(true);
    }
    const { disableScope } = useHotkeysContext();

    function handlePressEnterKey() {
        const nodes = usePlanningAppStore.getState().nodes;
        console.log("nodes:", usePlanningAppStore.getState().nodes);

        // 1. get selected node (if more than one selected, then display message that you can only select one)
        const selectedNodes = nodes.filter((node) => node.selected);
        if (selectedNodes.length === 0) {
            return;
        }

        if (selectedNodes.length >= 2) {
            toast.add({
                type: "error",
                description: `To edit a node, please select only one node`,
                priority: "high",
            });
            return;
        }

        const selectedNode = selectedNodes[0];
        if (selectedNode.type === "tempNode") {
            return;
        }

        // 2. If only one node selected, then open dialog to allow user to edit the node
        handleOpenDialog(selectedNode);
    }

    useHotkeys("enter", handlePressEnterKey, { scopes: [Scope.Graph] });

    // const handlePressEnterKey = useEffectEvent((e: KeyboardEvent) => {
    //     if (isDialogOpen) {
    //         // Add any other conditions that which requires us press Enter
    //         return;
    //     }
    //     if (e.key === Key.Enter) {
    //         e.preventDefault();

    //         const nodes = usePlanningAppStore.getState().nodes;
    //         console.log("nodes:", usePlanningAppStore.getState().nodes);

    //         // 1. get selected node (if more than one selected, then display message that you can only select one)
    //         const selectedNodes = nodes.filter((node) => node.selected);
    //         if (selectedNodes.length === 0) {
    //             return;
    //         }

    //         if (selectedNodes.length >= 2) {
    //             toast.add({
    //                 type: "error",
    //                 description: `To edit a node, please select only one node`,
    //                 priority: "high",
    //             });
    //             return;
    //         }

    //         const selectedNode = selectedNodes[0];
    //         if (selectedNode.type === "tempNode") {
    //             return;
    //         }

    //         // 2. If only one node selected, then open dialog to allow user to edit the node
    //         handleOpenDialog(selectedNode);
    //     }
    // });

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
    const handleCreateNewNode = useEffectEvent((e: KeyboardEvent) => {
        /**
         * TODO: create new node with keyboard shortcut
         * Different modes:
         * 1. Create parent node
         * 2. Create child node
         * 3. Create sibling node
         * 4. Create isolated node
         */
        if (e.ctrlKey) {
            if (e.key === Key.ArrowUp) {
                e.preventDefault();
                const nodes = usePlanningAppStore.getState().nodes;
                const selectedNodes = nodes.filter((node) => node.selected);

                if (selectedNodes.length === 0) {
                    return;
                }

                if (selectedNodes.length >= 2) {
                    toast.add({
                        type: "error",
                        description: `To create a new node from a selected node, please select only one node`,
                        priority: "high",
                    });
                    return;
                }

                const selectedNode = selectedNodes[0];

                connectingNodeIdRef.current = selectedNode.id;
                isFromTargetHandleRef.current = true;
                connectingToNodePositionRef.current = { x: 0, y: 0 };
                isCreatedByMouseClickRef.current = false;
                usePlanningAppStore
                    .getState()
                    .createTempNode(
                        selectedNode,
                        isFromTargetHandleRef.current,
                        connectingToNodePositionRef.current,
                        true,
                    );
            } else if (e.key === Key.ArrowDown) {
                e.preventDefault();

                const nodes = usePlanningAppStore.getState().nodes;
                const selectedNodes = nodes.filter((node) => node.selected);

                if (selectedNodes.length === 0) {
                    return;
                }

                if (selectedNodes.length >= 2) {
                    toast.add({
                        type: "error",
                        description: `To create a new node from a selected node, please select only one node`,
                        priority: "high",
                    });
                    return;
                }

                const selectedNode = selectedNodes[0];

                connectingNodeIdRef.current = selectedNode.id;
                isFromTargetHandleRef.current = false;
                connectingToNodePositionRef.current = { x: 0, y: 0 };
                isCreatedByMouseClickRef.current = false;

                usePlanningAppStore
                    .getState()
                    .createTempNode(
                        selectedNode,
                        isFromTargetHandleRef.current,
                        connectingToNodePositionRef.current,
                        true,
                    );
            }
        }
    });

    useEffect(() => {
        const controller = new AbortController();
        const options = { signal: controller.signal };
        window.addEventListener("keydown", handlePressCtrlS, options);
        window.addEventListener("keydown", handlePressDeleteKey, options);
        window.addEventListener("keydown", handleUndoRedo, options);
        window.addEventListener("keydown", handlePressF5Key, options);
        // window.addEventListener("keydown", handlePressEnterKey, options);
        window.addEventListener("keydown", handleArrowKeyDown, options);
        window.addEventListener("keyup", handleArrowKeyUp, options);
        window.addEventListener("blur", handleWindowBlur, options);
        window.addEventListener("click", handleClickOutsideReactFlow, options);
        window.addEventListener("keydown", handleCreateNewNode, options);

        return () => {
            controller.abort();
            if (timerIdRef.current !== null) {
                clearTimeout(timerIdRef.current);
            }
        };
    }, []);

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

    const { screenToFlowPosition } = useReactFlow();
    const connectingNodeIdRef = useRef<string>(null);
    const isFromTargetHandleRef = useRef<boolean>(null);
    const connectingToNodePositionRef = useRef<XYPosition>(null);
    const isCreatedByMouseClickRef = useRef<boolean>(null);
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
                        .createTempNode(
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

        setNodeContextMenuOpen(true);
        setRightClickedNode(node);
        setEvent(e);
    }

    return (
        <CreateNewNodeContext.Provider
            value={{
                connectingNodeIdRef,
                isFromTargetHandleRef,
                connectingToNodePositionRef,
                isCreatedByMouseClickRef,
            }}
        >
            <div className="h-200">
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
                    forceColorMode="dark"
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
                onOpenChange={setNodeContextMenuOpen}
                setRightClickedNode={setRightClickedNode}
                setEvent={setEvent}
            />
            <WorkItemDialog
                isDialogOpen={isDialogOpen}
                doubleClickedNode={doubleClickedNode}
                onOpenChange={setDialogOpen}
                setDoubleClickedNode={setDoubleClickedNode}
            />
            <AddNodeButton />
        </CreateNewNodeContext.Provider>
    );
}
