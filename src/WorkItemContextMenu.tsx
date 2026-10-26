import { useCallback } from "react";
import { useShallow } from "zustand/react/shallow";
import { useReactFlow } from "@xyflow/react";
import { type Edge } from "@xyflow/react";

import { usePlanningAppStore } from "./store.ts";
import type { PlanningAppState, WorkItemNode } from "./store.ts";
import { CurrentState } from "@/types/currentState.ts";

const selector = (state: PlanningAppState) => ({
    nodes: state.nodes,
    setNodes: state.setNodes,
    edges: state.edges,
    setEdges: state.setEdges,
    setWorkItemCurrentState: state.setWorkItemCurrentState,
    updateLayout: state.updateLayout,
});

type ContextMenuProps = {
    id: string;
    top: number;
    left: number;
    right: number;
    bottom: number;
};

/**
 * Checks whether a node specified by its ID is a leaf node
 * @param edges the list of all edges in the graph
 * @param id the node's ID
 * @returns true if the node is a leaf node; false otherwise
 */
function isLeafNode(edges: Edge[], id: string): boolean {
    // If arr.find cannot find an element that satisfies the condition, then it returns undefined
    const answer = edges.find((edge) => edge.source === id);
    return typeof answer === "undefined";
}

export function WorkItemContextMenu({ id, top, left, right, bottom, ...props }: ContextMenuProps) {
    const { getNode } = useReactFlow();
    const { nodes, setNodes, edges, setEdges, updateLayout, setWorkItemCurrentState } = usePlanningAppStore(
        useShallow(selector),
    );

    const duplicateNode = useCallback(() => {
        const originalNode = getNode(id);

        const newNode: WorkItemNode = {
            id: "1000", // TODO: update to something always unique
            data: { label: originalNode.data.label, currentState: CurrentState.UNRESOLVED },
            position: { x: 0, y: 0 },
        };

        updateLayout([...nodes, newNode], edges);
    }, [id, getNode]);

    const deleteNode = useCallback(() => {
        const remainingNodes: WorkItemNode[] = nodes.filter((node) => node.id !== id);
        const remainingEdges: Edge[] = edges.filter((edge) => edge.source !== id);

        updateLayout(remainingNodes, remainingEdges);
    }, [id]);

    // check if currentNode is a leaf node or not
    const currentNode = getNode(id);
    const currentNodeState = currentNode.data.currentState;
    const notLeafNode: boolean = !isLeafNode(edges, id);

    function handleUnresolvedButtonClick() {
        setWorkItemCurrentState(currentNode, CurrentState.UNRESOLVED);
    }
    function handleResolvedButtonClick() {
        setWorkItemCurrentState(currentNode, CurrentState.RESOLVED);
    }
    function handleLaterButtonClick() {
        setWorkItemCurrentState(currentNode, CurrentState.LATER);
    }
    return (
        <div style={{ top, left, right, bottom }} className="context-menu" {...props}>
            <button onClick={duplicateNode}>duplicate</button>
            <button onClick={deleteNode}>delete</button>
            <button
                onClick={handleUnresolvedButtonClick}
                disabled={notLeafNode || currentNodeState === CurrentState.UNRESOLVED}
            >
                Set state to UNRESOLVED
            </button>
            {/* <button onClick={handleUnresolvedButtonClick}>Set state to CurrentState.UNRESOLVED</button> */}
            <button
                onClick={handleResolvedButtonClick}
                disabled={notLeafNode || currentNodeState === CurrentState.RESOLVED}
            >
                Set state to RESOLVED
            </button>
            {/* <button onClick={handleResolvedButtonClick}>Set state to CurrentState.RESOLVED</button> */}
            <button onClick={handleLaterButtonClick} disabled={notLeafNode || currentNodeState === CurrentState.LATER}>
                Set state to LATER
            </button>
            {/* <button onClick={handleLaterButtonClick}>Set state to CurrentState.LATER</button> */}
        </div>
    );
}
