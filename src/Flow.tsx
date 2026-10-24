import { useCallback, useEffect, useRef, useState } from "react";
import {
    Background,
    ReactFlow,
    addEdge,
    ConnectionLineType,
    Panel,
    type Node,
    type Edge,
    type NodeMouseHandler,
} from "@xyflow/react";
import dagre from "@dagrejs/dagre";
import { useShallow } from "zustand/react/shallow";

import { ContextMenu } from "./ContextMenu.tsx";
import { WorkItemDialog } from "./WorkItemDialog.tsx";
import { useQuery } from "@tanstack/react-query";
import { AddNodeIcon } from "./AddNodeIcon.tsx";
import { usePlanningAppStore } from "./store.ts";
import type { PlanningAppState, WorkItemNode } from "./store.ts";

const dagreGraph = new dagre.graphlib.Graph().setDefaultEdgeLabel(() => ({}));

const NODE_WIDTH: number = 172;
const NODE_HEIGHT: number = 36;

type Direction = "TB" | "BT" | "LR" | "RL";

/**
 * Calculates the position of each node and edge
 * @param nodes a list of nodes (without positions)
 * @param edges a list of edges (without target position and source position)
 * @param direction direction of the graph
 * @returns an object which has a list of nodes and edges with their respective positions
 */
function getLayoutedElements(nodes: Node[], edges: Edge[], direction: Direction = "TB") {
    const isHorizontal: boolean = direction === "LR";
    dagreGraph.setGraph({ rankdir: direction });

    nodes.forEach((node: Node) => {
        dagreGraph.setNode(node.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
    });

    edges.forEach((edge: Edge) => {
        dagreGraph.setEdge(edge.source, edge.target);
    });

    dagre.layout(dagreGraph);

    const newNodes = nodes.map((node: Node) => {
        const nodeWithPosition = dagreGraph.node(node.id);
        const newNode = {
            ...node,
            targetPosition: isHorizontal ? "left" : "top",
            sourcePosition: isHorizontal ? "right" : "bottom",
            // We are shifting the dagre node position (anchor=center center) to the top left
            // so it matches the React Flow node anchor point (top left).
            position: {
                x: nodeWithPosition.x - NODE_WIDTH / 2,
                y: nodeWithPosition.y - NODE_HEIGHT / 2,
            },
        };

        return newNode;
    });

    return { nodes: newNodes, edges };
}
// const { nodes: layoutedNodes, edges: layoutedEdges } = getLayoutedElements(initialNodes, initialEdges);

async function fetchItemsEdges() {
    return await window.electronAPI.getItemsEdges();
}
// const selector = (state: PlanningAppState) => ({
//     nodes: state.nodes,
//     edges: state.edges,
//     onNodesChange: state.onNodesChange,
//     onEdgesChange: state.onEdgesChange,
//     addChildNode: state.addChildNode,
// });

export function Flow() {
    const [isDialogOpen, setDialogOpen] = useState<boolean>(false);
    const [doubleClickedNode, setDoubleClickedNode] = useState<WorkItemNode | null>(null);

    // When any changes occur to the nodes or edges, Flow gets re-rendered
    const { nodes, setNodes, edges, setEdges, onNodesChange, onEdgesChange } = usePlanningAppStore();
    // TODO: when the app is completed, replace the line above with below AND update the selector above
    // const { nodes, setNodes, edges, setEdges, onNodesChange, onEdgesChange } = usePlanningAppStore(
    //     useShallow(selector),
    // );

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

        const { nodes: layoutedNodes, edges: layoutedEdges } = getLayoutedElements(data.nodes, data.edges);

        setNodes(layoutedNodes);
        setEdges(layoutedEdges);
    }, [data, setNodes, setEdges]);

    // --------------------------------------------------------------------------------------------------
    // Event handler. Gets called when user double clicks a node
    const onNodeDoubleClick: NodeMouseHandler = useCallback((_event: React.MouseEvent, node: Node) => {
        setDoubleClickedNode(node);
        setDialogOpen(true);
    }, []);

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
    const onLayout = useCallback(
        (direction) => {
            const { nodes: layoutedNodes, edges: layoutedEdges } = getLayoutedElements(nodes, edges, direction);

            setNodes([...layoutedNodes]);
            setEdges([...layoutedEdges]);
        },
        [nodes, edges],
    );

    // --------------------------------------------------------------------------------------------------

    // Event handler. Gets called when user right click on node
    const onNodeContextMenu = useCallback(
        (event: React.MouseEvent, node: Node) => {
            // Prevent native context menu from showing
            event.preventDefault();

            // Calculate position of the context menu. We want to make sure it
            // doesn't get positioned off-screen.
            const pane = ref.current.getBoundingClientRect();
            console.log("FlowHeight:", pane.height);
            console.log("FlowWidth:", pane.width);
            setMenu({
                id: node.id,
                top: event.clientY < pane.height - 200 && event.clientY,
                left: event.clientX < pane.width - 200 && event.clientX,
                right: event.clientX >= pane.width - 200 && pane.width - event.clientX,
                bottom: event.clientY >= pane.height - 200 && pane.height - event.clientY,
            });
        },
        [setMenu],
    );
    // Close the context menu if it's open whenever the window is clicked.
    const onPaneClick = useCallback(() => setMenu(null), [setMenu]);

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
                    onNodesChange={onNodesChange}
                    onEdgesChange={onEdgesChange}
                    onNodeDoubleClick={onNodeDoubleClick}
                    onConnect={onConnect}
                    onPaneClick={onPaneClick}
                    onNodeContextMenu={onNodeContextMenu}
                    connectionLineType={ConnectionLineType.SmoothStep}
                    fitView
                    colorMode="system"
                >
                    <Panel position="top-right">
                        <button className="xy-theme__button" onClick={() => onLayout("TB")}>
                            vertical layout
                        </button>
                        <button className="xy-theme__button" onClick={() => onLayout("LR")}>
                            horizontal layout
                        </button>
                    </Panel>
                    <Background />
                    {menu && <ContextMenu onClick={onPaneClick} {...menu} />}
                    {/* <AddTaskIcon /> */}
                </ReactFlow>
            </div>
            <WorkItemDialog
                isDialogOpen={isDialogOpen}
                setDialogOpen={setDialogOpen}
                doubleClickedNode={doubleClickedNode}
                setDoubleClickedNode={setDoubleClickedNode}
            />
            <AddNodeIcon ref={ref} />
        </>
    );
}
