import { useCallback, useEffect, useRef, useState, RefObject } from "react";
import {
    addEdge,
    Background,
    ReactFlow,
    ConnectionLineType,
    Panel,
    type Edge,
    useReactFlow,
    useStoreApi,
    NodeOrigin,
    OnConnectEnd,
    OnConnectStart,
    Controls,
    InternalNode,
    Connection,
    MarkerType,
    type DefaultEdgeOptions,
} from "@xyflow/react";
import dagre from "@dagrejs/dagre";
import { useShallow } from "zustand/react/shallow";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "@/components/ui/toast";
import { Switch } from "@/components/ui/switch";
import { Field, FieldGroup, FieldLabel, FieldContent, FieldDescription } from "@/components/ui/field";

import { WorkItemContextMenu } from "./WorkItemContextMenu.tsx";
import { WorkItemDialog } from "./WorkItemDialog.tsx";
import { AddNodeButton } from "./AddNodeButton.tsx";
import { usePlanningAppStore, type PlanningAppState } from "./store/store.ts";
import type { WorkItemNode } from "@/types/workItemNode.ts";
import { Direction } from "@/types/direction.ts";
import { SettingsDrawer } from "./SettingsDrawer.tsx";
import type { GetDataReturnType } from "@/types/getDataReturnType.ts";
import { NODE_WIDTH, NODE_HEIGHT } from "@/renderer/utils/nodeSize.ts";
import { configureGraphElements, setNodesColor } from "@/renderer/utils/configureGraphElements.ts";

type SaveDataVariables = {
    nodes: WorkItemNode[];
    edges: Edge[];
    newIsApplyColor: boolean;
    newIsAutoLayout: boolean;
};

async function fetchFromDataBase(): Promise<GetDataReturnType> {
    // TODO: add error handling
    return await window.electronAPI.getData();
}

async function saveToDatabase({ nodes, edges, newIsApplyColor, newIsAutoLayout }: SaveDataVariables): Promise<void> {
    const response: boolean = await window.electronAPI.saveData(nodes, edges, newIsApplyColor, newIsAutoLayout);

    if (!response) {
        throw new Error("Failed to save data.");
    }
}

function selector(state: PlanningAppState) {
    return {
        nodes: state.nodes,
        edges: state.edges,
        isApplyColor: state.isApplyColor,
        isAutoLayout: state.isAutoLayout,
        setApplyColor: state.setApplyColor,
        setAutoLayout: state.setAutoLayout,
        updateLayout: state.updateLayout,
        onNodesChange: state.onNodesChange,
        onEdgesChange: state.onEdgesChange,
        deleteNodes: state.deleteNodes,
        addNewEdge: state.addNewEdge,
        addChildNode: state.addChildNode,
    };
}

export const dagreGraph = new dagre.graphlib.Graph().setDefaultEdgeLabel(() => ({}));

export function Flow() {
    // State for controlling the dialog's open or close state
    const [isDialogOpen, setDialogOpen] = useState<boolean>(false);
    const [doubleClickedNode, setDoubleClickedNode] = useState<WorkItemNode | null>(null);

    // --------------------------------------------------------------------------------------------------
    const store = useStoreApi();

    const {
        nodes,
        edges,
        isApplyColor,
        isAutoLayout,
        setApplyColor,
        setAutoLayout,
        updateLayout,
        onNodesChange,
        onEdgesChange,
        deleteNodes,
        addChildNode,
        addNewEdge,
    } = usePlanningAppStore(useShallow(selector));
    const { getNodes } = useReactFlow();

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
        // setApplyColor(data.settings.apply_color);
        // setAutoLayout(data.settings.auto_layout);
        const { nodes: layoutedNodes, edges: layoutedEdges } = configureGraphElements(
            data.nodes,
            data.edges,
            Direction.TB,
            dagreGraph,
            NODE_WIDTH,
            NODE_HEIGHT,
        );
        let newNodes: WorkItemNode[] = layoutedNodes;
        let newEdges: Edge[] = layoutedEdges;
        const { nodes: coloredNodes, edges: coloredEdges } = setNodesColor(
            layoutedNodes,
            layoutedEdges,
            data.settings.apply_color,
        );
        newNodes = coloredNodes;
        newEdges = coloredEdges;

        usePlanningAppStore.setState(() => ({
            nodes: [...newNodes],
            edges: [...newEdges],
            isApplyColor: data.settings.apply_color,
            isAutoLayout: data.settings.auto_layout,
        }));
    }, [data]);

    // --------------------------------------------------------------------------------------------------
    // Save current nodes and edges state to database
    const { mutate } = useMutation({
        mutationFn: saveToDatabase,
        onSuccess: () => {
            toast.add({
                description: "All changes are successfully saved.",
            });
        },
        onError: (e) => {
            console.error(e);
            toast.add({
                type: "error",
                description: `${e.name}: ${e.message}`,
                priority: "high",
            });
        },
    });

    useEffect(() => {
        function handleCtrlS(e: KeyboardEvent) {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
                // Prevent the browser's default "Save Page" dialog from opening
                e.preventDefault();

                // send the current state to the main process for saving to the database
                mutate({
                    nodes: usePlanningAppStore.getState().nodes,
                    edges: usePlanningAppStore.getState().edges,
                    newIsApplyColor: usePlanningAppStore.getState().isApplyColor,
                    newIsAutoLayout: usePlanningAppStore.getState().isAutoLayout,
                });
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
        function handleDeleteKey(e: KeyboardEvent) {
            if (e.key === "Delete") {
                const nodeIdSet = new Set<string>();
                for (const node of getNodes()) {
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
        window.addEventListener("keydown", handleDeleteKey, {
            signal: controller.signal,
        });

        return () => {
            controller.abort();
        };
    }, []);

    // --------------------------------------------------------------------------------------------------
    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
                event.preventDefault();

                if (event.shiftKey) {
                    usePlanningAppStore.getState().redo();
                } else {
                    usePlanningAppStore.getState().undo();
                }
            }

            if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "y") {
                event.preventDefault();
                usePlanningAppStore.getState().redo();
            }
        };

        window.addEventListener("keydown", handleKeyDown);

        return () => {
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, []);
    // --------------------------------------------------------------------------------------------------
    /**
     * This event handler is called when user double clicked on a node.
     * This will open a dialog which allows user to edit the node.
     * @param _ Event object, not used
     * @param node the node being double clicked
     */
    function handleNodeDoubleClick(_: React.MouseEvent, node: WorkItemNode) {
        setDoubleClickedNode(node);
        setDialogOpen(true);
    }

    /**
     * This event handler is called when the `open` state of shadcn Dialog component
     * is changed from true to false or vice versa
     * @param newIsOpen true if the dialog is opened, false if the dialog is closed
     */
    function handleOpenChange(newIsOpen: boolean): void {
        // set Dialog from open to close or vice versa
        setDialogOpen(newIsOpen);

        // if dialog is getting closed, also set the doubleClickedNode state to null
        if (!newIsOpen) {
            setDoubleClickedNode(null);
        }
    }

    // --------------------------------------------------------------------------------------------------
    // The code below handle the case when user drags from a source node's handler
    // then drops at pane. This creates a new child node with a new edge connecting the two nodes

    const { screenToFlowPosition } = useReactFlow();
    const connectingNodeId: RefObject<string | null> = useRef<string | null>(null);

    const getChildNodePosition = (event: MouseEvent | TouchEvent, parentNode?: InternalNode) => {
        const { domNode } = store.getState();

        if (
            !domNode ||
            // we need to check if these properites exist, because when a node is not initialized yet,
            // it doesn't have a positionAbsolute nor a width or height
            !parentNode?.internals.positionAbsolute ||
            !parentNode?.measured.width ||
            !parentNode?.measured.height
        ) {
            return;
        }

        // we need to remove the wrapper bounds, in order to get the correct mouse position
        const panePosition = screenToFlowPosition({
            x: "clientX" in event ? event.clientX : event.touches[0].clientX,
            y: "clientY" in event ? event.clientY : event.touches[0].clientY,
        });

        // we are calculating with positionAbsolute here because child nodes are positioned relative to their parent
        return {
            x: panePosition.x - parentNode.internals.positionAbsolute.x,
            y: panePosition.y - parentNode.internals.positionAbsolute.y,
        };
    };

    const onConnectStart: OnConnectStart = useCallback((_, { nodeId }) => {
        // we need to remember where the connection started so we can add the new node to the correct parent on connect end
        connectingNodeId.current = nodeId;
    }, []);

    const onConnectEnd: OnConnectEnd = useCallback(
        (event) => {
            const { nodeLookup } = store.getState();
            const targetIsPane = (event.target as Element).classList.contains("react-flow__pane");
            const node = (event.target as Element).closest(".react-flow__node");

            if (node) {
                node.querySelector("input")?.focus({ preventScroll: true });
            } else if (targetIsPane && connectingNodeId.current) {
                const parentNode = nodeLookup.get(connectingNodeId.current);

                if (parentNode) {
                    const childNodePosition = getChildNodePosition(event, parentNode);

                    if (childNodePosition) {
                        addChildNode(parentNode, childNodePosition);
                    }
                }
            }
        },
        [getChildNodePosition],
    );
    // --------------------------------------------------------------------------------------------------

    /**
     * This event handler is called when user drags from a source node's handler then drops at another node's handler
     * This connects two nodes together with a newly created edge
     * @param connection an object containing the source node's ID and target node's ID
     */
    function onConnect(connection: Connection) {
        addNewEdge(connection.source, connection.target);
    }
    // --------------------------------------------------------------------------------------------------
    // Event handler. Gets called when user changes between vertical and horizontal layout
    function onLayout(direction: Direction) {
        // TODO: fix this
        updateLayout(nodes, edges, direction);
    }

    // --------------------------------------------------------------------------------------------------

    /**
     * This event handler gets called when the user right clicks on a node
     * This displays a context menu which allows user to perform certain actions on a node
     * @param e Event object
     * @param node The node user right clicked on
     */
    function onNodeContextMenu(e: React.MouseEvent, node: WorkItemNode): void {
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
                    onConnectStart={onConnectStart}
                    onConnectEnd={onConnectEnd}
                    onConnect={onConnect}
                    onPaneClick={handleCloseMenu}
                    onNodeClick={handleCloseMenu}
                    onEdgeClick={handleCloseMenu}
                    onNodeContextMenu={onNodeContextMenu}
                    connectionLineType={ConnectionLineType.SmoothStep}
                    fitView
                    colorMode="system"
                >
                    <Panel position="top-right">
                        <SettingsDrawer />
                        <button className="xy-theme__button" onClick={() => onLayout(Direction.TB)}>
                            vertical layout
                        </button>
                        <button className="xy-theme__button" onClick={() => onLayout(Direction.LR)}>
                            horizontal layout
                        </button>
                    </Panel>
                    <Background />
                    {menu && <WorkItemContextMenu {...menu} />}
                    {/* <AddTaskIcon /> */}
                </ReactFlow>
            </div>
            {/* <SettingsDrawer /> */}
            <WorkItemDialog
                isDialogOpen={isDialogOpen}
                doubleClickedNode={doubleClickedNode}
                onOpenChange={handleOpenChange}
            />
            <AddNodeButton />
        </>
    );
}
