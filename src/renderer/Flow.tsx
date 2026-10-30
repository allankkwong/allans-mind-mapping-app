import { useCallback, useEffect, useRef, useState } from "react";
import {
    Background,
    ReactFlow,
    addEdge,
    ConnectionLineType,
    Panel,
    type Edge,
    type NodeMouseHandler,
} from "@xyflow/react";
import dagre from "@dagrejs/dagre";
import { useShallow } from "zustand/react/shallow";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "@/components/ui/toast";

import { WorkItemContextMenu } from "./WorkItemContextMenu.tsx";
import { WorkItemDialog } from "./WorkItemDialog.tsx";
import { AddNodeIcon } from "./AddNodeIcon.tsx";
import { usePlanningAppStore, type PlanningAppState } from "./store.ts";
import type { WorkItemNode } from "@/types/workItemNode.ts";
import { CurrentStatus } from "@/types/currentStatus.ts";
import { Direction } from "@/types/direction.ts";

export const dagreGraph = new dagre.graphlib.Graph().setDefaultEdgeLabel(() => ({}));

// const NODE_WIDTH: number = 172;
// const NODE_HEIGHT: number = 36;

// /**
//  * 1. Calculates the position of each node and edge according to dagre layout algorithm
//  * 2. Set the background color of each node dynamically according to its currentState
//  * @param nodes a list of nodes (without positions)
//  * @param edges a list of edges (without target position and source position)
//  * @param direction direction of the graph
//  * @returns an object which has a list of nodes and edges with their respective positions
//  */
// export function configureGraphElements(nodes: WorkItemNode[], edges: Edge[], direction: Direction = Direction.TB, dagreGraph: Graph<any, any, any>, NODE_WIDTH: number, NODE_HEIGHT: number) {
//     // TODO:
//     // Store direction somewhere in state so that everytime I call configureGraphElements,
//     // I can dynamically retrieve the user's decision from that state
//     // -    Store state in URL (learn Tanstack Query)

//     // 1. Calculates the position of each node and edge according to dagre layout algorithm
//     const isHorizontal: boolean = direction === Direction.LR;
//     dagreGraph.setGraph({ rankdir: direction });

//     nodes.forEach((node: WorkItemNode) => {
//         dagreGraph.setNode(node.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
//     });

//     edges.forEach((edge: Edge) => {
//         dagreGraph.setEdge(edge.source, edge.target);
//     });

//     dagre.layout(dagreGraph);

//     const newNodes = nodes.map((node: WorkItemNode) => {
//         const nodeWithPosition = dagreGraph.node(node.id);
//         const newNode = {
//             ...node,
//             targetPosition: isHorizontal ? "left" : "top",
//             sourcePosition: isHorizontal ? "right" : "bottom",
//             // We are shifting the dagre node position (anchor=center center) to the top left
//             // so it matches the React Flow node anchor point (top left).
//             position: {
//                 x: nodeWithPosition.x - NODE_WIDTH / 2,
//                 y: nodeWithPosition.y - NODE_HEIGHT / 2,
//             },
//         };

//         // 2. Set the background color of each node dynamically according to its currentStatus
//         // update new color based on node.data.currentStatus
//         newNode.style = {
//             color: "black",
//         };
//         switch (newNode.data.currentStatus) {
//             case CurrentStatus.UNRESOLVED:
//                 newNode.style.backgroundColor = "yellow";
//                 break;
//             case CurrentStatus.RESOLVED:
//                 newNode.style.backgroundColor = "green";
//                 break;
//             case CurrentStatus.LATER:
//                 newNode.style.backgroundColor = "red";
//                 break;
//         }
//         return newNode;
//     });
//     return { nodes: newNodes, edges };
// }

async function fetchItemsEdges() {
    // TODO: add error handling
    return await window.electronAPI.getItemsEdges();
}

async function saveToDatabase({ nodes, edges }: SaveDataVariables): Promise<void> {
    const response = await window.electronAPI.saveData(nodes, edges);

    if (!response) {
        throw new Error("Failed to save data.");
    }
}

type SaveDataVariables = {
    nodes: WorkItemNode[];
    edges: Edge[];
};

function selector(state: PlanningAppState) {
    return {
        nodes: state.nodes,
        edges: state.edges,
        setEdges: state.setEdges,
        updateLayout: state.updateLayout,
        onNodesChange: state.onNodesChange,
        onEdgesChange: state.onEdgesChange,
    };
}

export function Flow() {
    // State for controlling the dialog's open or close state
    const [isDialogOpen, setDialogOpen] = useState<boolean>(false);
    const [doubleClickedNode, setDoubleClickedNode] = useState<WorkItemNode | null>(null);

    // --------------------------------------------------------------------------------------------------
    const { nodes, edges, setEdges, updateLayout, onNodesChange, onEdgesChange } = usePlanningAppStore(
        useShallow(selector),
    );

    // --------------------------------------------------------------------------------------------------
    const [menu, setMenu] = useState(null);
    const ref: React.Ref<HTMLDivElement | null> = useRef<HTMLDivElement | null>(null);

    // --------------------------------------------------------------------------------------------------
    // Fetching data from backend
    const { isPending, isError, data, error } = useQuery({
        queryFn: fetchItemsEdges,
        queryKey: ["itemEdges"],
    });

    useEffect(() => {
        if (!data) {
            return;
        }

        updateLayout(data.nodes, data.edges);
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

                // Obtain the most updated nodes and edges
                const currentNodes = usePlanningAppStore.getState().nodes;
                const currentEdges = usePlanningAppStore.getState().edges;

                // send the current state to the main process for saving to the database
                mutate({
                    nodes: currentNodes,
                    edges: currentEdges,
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
    // Event handler. Allows user to connect two nodes by dragging from on handle to another one
    // When connection occurs, a new Edge is added between the two nodes (Flow gets re-rendered)
    const onConnect = useCallback(
        (params) =>
            setEdges((eds: Edge[]) =>
                addEdge(
                    {
                        ...params,
                        type: ConnectionLineType.SmoothStep,
                        animated: true,
                    },
                    eds,
                ),
            ),
        [],
    );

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
        const pane = ref.current.getBoundingClientRect();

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
     * This event handler gets called when user left clicks anywhere on the screen.
     * This closes the context menu if it's currently open.
     */
    function onPaneClick() {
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
                    deleteKeyCode={["Delete", "Backspace"]}
                    onNodesChange={onNodesChange}
                    onEdgesChange={onEdgesChange}
                    onNodeDoubleClick={handleNodeDoubleClick}
                    onConnect={onConnect}
                    onPaneClick={onPaneClick}
                    onNodeContextMenu={onNodeContextMenu}
                    connectionLineType={ConnectionLineType.SmoothStep}
                    fitView
                    colorMode="system"
                >
                    <Panel position="top-right">
                        <button className="xy-theme__button" onClick={() => onLayout(Direction.TB)}>
                            vertical layout
                        </button>
                        <button className="xy-theme__button" onClick={() => onLayout(Direction.LR)}>
                            horizontal layout
                        </button>
                    </Panel>
                    <Background />
                    {menu && <WorkItemContextMenu onClick={onPaneClick} {...menu} />}
                    {/* <AddTaskIcon /> */}
                </ReactFlow>
            </div>
            <WorkItemDialog
                isDialogOpen={isDialogOpen}
                doubleClickedNode={doubleClickedNode}
                onOpenChange={handleOpenChange}
            />
            <AddNodeIcon />
        </>
    );
}
