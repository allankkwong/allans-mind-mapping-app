import { useEffect, useRef, useState, RefObject } from "react";
import {
    Background,
    ReactFlow,
    ConnectionLineType,
    Panel,
    type Edge,
    useReactFlow,
    useStoreApi,
    NodeOrigin,
    InternalNode,
    Connection,
    type OnConnectStartParams,
} from "@xyflow/react";
import dagre from "@dagrejs/dagre";
import { useShallow } from "zustand/react/shallow";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "@/components/ui/toast";
import { v7 as uuidv7 } from "uuid";

import { WorkItemContextMenu } from "./WorkItemContextMenu.tsx";
import { WorkItemDialog } from "./WorkItemDialog.tsx";
import { AddNodeButton } from "./AddNodeButton.tsx";
import { usePlanningAppStore, type PlanningAppState } from "./store/store.ts";
import type { WorkItemNode } from "@/types/workItemNode.ts";
import { SettingsDrawer } from "./SettingsDrawer.tsx";
import type { GetDataReturnType } from "@/types/getDataReturnType.ts";
import type { SaveDataVariables } from "@/types/saveDataVariables.ts";
import { configureGraphElements, setNodesBackgroundColor } from "@/renderer/utils/configureGraphElements.ts";
import { AppQuitAlertDialog } from "./AppQuitAlertDialog.tsx";
import { LeftSidebarProvider } from "./LeftSidebarProvider.tsx";

async function fetchFromDataBase(): Promise<GetDataReturnType> {
    // TODO: add error handling
    return await window.electronAPI.getData(
        uuidv7({
            msecs: 0,
            random: new Uint8Array(16).fill(0),
            seq: 0,
        }),
    );
}
export let unSavedChangesExists = {
    status: false,
};
async function saveToDatabase(variables: SaveDataVariables): Promise<void> {
    const response: boolean = await window.electronAPI.saveData(
        uuidv7({
            msecs: 0,
            random: new Uint8Array(16).fill(0),
            seq: 0,
        }),
        "Graph 1",
        variables.nodes,
        variables.edges,
        variables.settingsObj,
    );

    if (!response) {
        throw new Error("Failed to save data.");
    }

    unSavedChangesExists.status = false;
}

function selector(state: PlanningAppState) {
    return {
        nodes: state.nodes,
        edges: state.edges,
        updateLayout: state.updateLayout,
        onNodesChange: state.onNodesChange,
        onEdgesChange: state.onEdgesChange,
        deleteNodes: state.deleteNodes,
        addNewEdge: state.addNewEdge,
        addConnectedToNode: state.addConnectedToNode,
    };
}

export const dagreGraph = new dagre.graphlib.Graph().setDefaultEdgeLabel(() => ({}));
const NODE_ORIGIN: NodeOrigin = [0.5, 0.5];

export function Flow() {
    // State for controlling the dialog's open or close state
    const [isDialogOpen, setDialogOpen] = useState<boolean>(false);
    const [doubleClickedNode, setDoubleClickedNode] = useState<WorkItemNode | null>(null);

    // --------------------------------------------------------------------------------------------------
    // State for controlling the Alert Dialog's open or close state
    const [isAppQuitAlertDialogOpen, setAppQuitAlertDialogOpen] = useState<boolean>(false);

    // --------------------------------------------------------------------------------------------------
    const store = useStoreApi();

    const { nodes, edges, updateLayout, onNodesChange, onEdgesChange, deleteNodes, addConnectedToNode, addNewEdge } =
        usePlanningAppStore(useShallow(selector));

    // --------------------------------------------------------------------------------------------------
    const [menu, setMenu] = useState(null);
    const ref: RefObject<HTMLDivElement | null> = useRef<HTMLDivElement | null>(null);

    // --------------------------------------------------------------------------------------------------
    // Fetching data from backend
    const { isPending, isError, data, error } = useQuery({
        queryFn: fetchFromDataBase,
        queryKey: ["itemEdges"],
    });
    useEffect(() => {
        if (!data) {
            return;
        }

        const layoutedNodesEdges = configureGraphElements(data.nodes, data.edges, data.settings.direction, true);
        let newNodes: WorkItemNode[] = layoutedNodesEdges.nodes;
        const newEdges: Edge[] = layoutedNodesEdges.edges;

        newNodes = setNodesBackgroundColor(newNodes, data.settings.isApplyColor);

        usePlanningAppStore.setState(() => ({
            nodes: newNodes,
            edges: newEdges,
            settings: data.settings,
        }));
    }, [data]);

    // --------------------------------------------------------------------------------------------------
    // Save current nodes and edges state to database
    const { mutateAsync } = useMutation({
        mutationFn: saveToDatabase,
    });

    // --------------------------------------------------------------------------------------------------
    useEffect(() => {
        async function handleCtrlS(e: KeyboardEvent) {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
                // Prevent the browser's default "Save Page" dialog from opening
                e.preventDefault();

                // send the current state to the main process for saving to the database
                try {
                    await mutateAsync({
                        nodes: usePlanningAppStore.getState().nodes,
                        edges: usePlanningAppStore.getState().edges,
                        settingsObj: usePlanningAppStore.getState().settings,
                    });
                    toast.add({
                        description: "All changes are successfully saved.",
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
        }

        const controller = new AbortController();
        window.addEventListener("keydown", handleCtrlS, {
            signal: controller.signal,
        });

        return () => {
            controller.abort();
        };
    }, []);

    // --------------------------------------------------------------------------------------------------
    useEffect(() => {
        function handlePressDeleteKey(e: KeyboardEvent) {
            if (e.key === "Delete") {
                const nodes = usePlanningAppStore.getState().nodes;
                const nodeIdSet = new Set<string>();
                for (const node of nodes) {
                    if (node.selected) {
                        nodeIdSet.add(node.id);
                    }
                }

                if (nodeIdSet.size === 0) {
                    return;
                }
                deleteNodes(nodeIdSet);
            }
        }

        const controller = new AbortController();
        window.addEventListener("keydown", handlePressDeleteKey, {
            signal: controller.signal,
        });

        return () => {
            controller.abort();
        };
    }, []);

    // --------------------------------------------------------------------------------------------------
    useEffect(() => {
        function handleUndoRedo(e: KeyboardEvent) {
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
        }

        window.addEventListener("keydown", handleUndoRedo);

        return () => {
            window.removeEventListener("keydown", handleUndoRedo);
        };
    }, []);
    // --------------------------------------------------------------------------------------------------
    useEffect(() => {
        function handlePressF5Key(e: KeyboardEvent) {
            if (e.key === "F5") {
                e.preventDefault();
                updateLayout();
            }
        }

        const controller = new AbortController();
        window.addEventListener("keydown", handlePressF5Key, {
            signal: controller.signal,
        });

        return () => {
            controller.abort();
        };
    }, []);

    // --------------------------------------------------------------------------------------------------
    /**
     * This event handler is called when user double clicked on a node.
     * This will open a dialog which allows user to edit the node.
     */
    function handleNodeDoubleClick(_: React.MouseEvent, node: WorkItemNode) {
        handleOpenDialog(node);
    }

    function handleOpenDialog(node: WorkItemNode) {
        setDoubleClickedNode(node);
        setDialogOpen(true);
    }

    // useEffect(() => {
    //     function handlePressEnterKey(e: KeyboardEvent) {
    //         if (e.key === "Enter") {
    //             e.preventDefault();

    //             const nodes = usePlanningAppStore.getState().nodes;
    //             // 1. get selected node (if more than one selected, then display message that you can only select one)
    //             const selectedNodesId = new Set<string>();
    //             for (const node of nodes) {
    //                 if (node.selected) {
    //                     selectedNodesId.add(node.id);
    //                 }
    //             }

    //             if (selectedNodesId.size === 0) {
    //                 return;
    //             }

    //             if (selectedNodesId.size >= 2) {
    //                 toast.add({
    //                     type: "error",
    //                     description: `To edit a node, please select only one node`,
    //                     priority: "high",
    //                 });
    //                 return;
    //             }

    //             // 2. If only one node selected, then open dialog to allow user to edit the node
    //             handleOpenDialog(nodes[0]);
    //         }
    //     }

    //     const controller = new AbortController();
    //     window.addEventListener("keydown", handlePressEnterKey, {
    //         signal: controller.signal,
    //     });

    //     return () => {
    //         controller.abort();
    //     };
    // }, []);
    // --------------------------------------------------------------------------------------------------
    useEffect(() => {
        function handleUserQuitApp() {
            if (!unSavedChangesExists.status) {
                // if there are no unsaved changes, just quit app without displaying the alert dialog
                window.electronAPI.quitApp();
                return;
            }

            setAppQuitAlertDialogOpen(true);
        }
        const cleanupFunction: () => void = window.electronAPI.onBeforeQuit(handleUserQuitApp);

        return cleanupFunction;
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
    const connectingNodeId: RefObject<string | null> = useRef<string | null>(null);
    const isFromTargetHandle: RefObject<boolean | null> = useRef<boolean | null>(null);

    /**
     *
     * @param event event object passed from the onConnectEnd event
     * @param connectingFromNode The node which the user started the connection from
     * @returns
     */
    const getConnectingToNodePosition = (event: MouseEvent | TouchEvent, connectingFromNode?: InternalNode) => {
        // In React Flow, domNode is a reference to the HTML DOM element that serves as the root container of the React Flow instance.
        const { domNode } = store.getState();

        if (
            !domNode ||
            // we need to check if these properites exist, because when a node is not initialized yet,
            // it doesn't have a positionAbsolute nor a width or height
            !connectingFromNode?.internals.positionAbsolute ||
            !connectingFromNode?.measured.width ||
            !connectingFromNode?.measured.height
        ) {
            return;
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
    };

    function handleConnectStart(event: MouseEvent | TouchEvent, params: OnConnectStartParams): void {
        // if connectionStart handle is a target handle (top/left), then point from child to parent
        // else: point from parent to child (current way)
        // remember whether the connection started from a target handle
        isFromTargetHandle.current = params.handleType === "target";

        // we need to remember where the connection started so we can add the new node to the correct parent on connect end
        connectingNodeId.current = params.nodeId;
    }

    function handleConnectEnd(event: MouseEvent | TouchEvent) {
        const { nodeLookup } = store.getState();
        const targetIsPane = (event.target as Element).classList.contains("react-flow__pane");
        const node = (event.target as Element).closest(".react-flow__node");

        if (node) {
            node.querySelector("input")?.focus({ preventScroll: true });
        } else if (targetIsPane && connectingNodeId.current) {
            // the node user started dragging from
            const connectingFromNode = nodeLookup.get(connectingNodeId.current);
            if (connectingFromNode) {
                const connectingToNodePosition = getConnectingToNodePosition(event, connectingFromNode);

                if (isWithinHandleHitRange()) {
                    // check whether mouse drop position is within the hitting range of a node's handle
                    // if so, then do nothing (and let the edge connect to node)
                    return;
                }

                if (connectingToNodePosition) {
                    if (isFromTargetHandle.current !== null) {
                        addConnectedToNode(connectingFromNode, connectingToNodePosition, isFromTargetHandle.current);
                    }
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
        addNewEdge(connection.source, connection.target);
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

        // Calculate position of the context menu. We want to make sure it
        // doesn't get positioned off-screen.
        const pane = ref!.current!.getBoundingClientRect();

        setMenu({
            rightClickedNode: node,

            // if the statement on the LEFT of && return false, CSS will ignore this property
            top: e.clientY < pane.height - 200 && e.clientY,
            left: e.clientX < pane.width - 200 && e.clientX,
            right: e.clientX >= pane.width - 200 && pane.width - e.clientX,
            bottom: e.clientY >= pane.height - 200 && pane.height - e.clientY,
        });
    }

    /**
     * This event handler gets called when user left clicks anywhere on the screen (i.e.: pane, node and edge)
     * This closes the context menu if it's currently open.
     */
    function handleCloseMenu() {
        if (menu !== null) {
            setMenu(null);
        }
    }

    // --------------------------------------------------------------------------------------------------
    // useEffect(() => {
    //     console.log("nodes:", nodes);
    //     console.log("edges:", edges);
    // });

    if (isPending) {
        return <span>Loading...</span>;
    }

    if (isError) {
        return <span>Error: {error.message}</span>;
    }

    return (
        <>
            <div className="h-200">
                <ReactFlow
                    ref={ref}
                    nodes={nodes}
                    edges={edges}
                    deleteKeyCode={[]}
                    onNodesChange={onNodesChange}
                    onEdgesChange={onEdgesChange}
                    onNodeDoubleClick={handleNodeDoubleClick}
                    onConnectStart={handleConnectStart}
                    onConnectEnd={handleConnectEnd}
                    onConnect={handleOnConnect}
                    onPaneClick={handleCloseMenu}
                    onNodeClick={handleCloseMenu}
                    onEdgeClick={handleCloseMenu}
                    onNodeContextMenu={handleOnNodeContextMenu}
                    nodeOrigin={NODE_ORIGIN}
                    connectionLineType={ConnectionLineType.SmoothStep}
                    fitView
                    colorMode="system"
                >
                    <Panel position="top-left">
                        <LeftSidebarProvider />
                    </Panel>
                    <Panel position="top-right">
                        <SettingsDrawer />
                    </Panel>
                    <Background />
                    {menu && <WorkItemContextMenu {...menu} />}
                </ReactFlow>
            </div>
            {/* <SettingsDrawer /> */}
            <WorkItemDialog
                isDialogOpen={isDialogOpen}
                doubleClickedNode={doubleClickedNode}
                onOpenChange={setDialogOpen}
                setDoubleClickedNode={setDoubleClickedNode}
            />
            <AppQuitAlertDialog
                isOpen={isAppQuitAlertDialogOpen}
                onOpenChange={setAppQuitAlertDialogOpen}
                mutateAsync={mutateAsync}
            />
            <AddNodeButton />
        </>
    );
}
