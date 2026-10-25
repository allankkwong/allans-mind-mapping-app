import { useCallback } from "react";
import { useShallow } from "zustand/react/shallow";
import { useReactFlow } from "@xyflow/react";
import { type Edge } from "@xyflow/react";

import { usePlanningAppStore } from "./store.ts";
import type { PlanningAppState, WorkItemNode } from "./store.ts";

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
function isLeafNode(edges: Edge[], id: string) {
    const answer = edges.find((edge) => edge.source === id);
    return typeof answer !== "undefined";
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
            data: { label: originalNode.data.label, currentState: "unresolved" },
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
        setWorkItemCurrentState(currentNode, "unresolved");
    }
    function handleResolvedButtonClick() {
        setWorkItemCurrentState(currentNode, "resolved");
    }
    function handleLaterButtonClick() {
        setWorkItemCurrentState(currentNode, "later");
    }
    return (
        <div style={{ top, left, right, bottom }} className="context-menu" {...props}>
            <button onClick={duplicateNode}>duplicate</button>
            <button onClick={deleteNode}>delete</button>
            {/* <button onClick={handleUnresolvedButtonClick} disabled={notLeafNode || currentNodeState === "unresolved"}> */}
            <button onClick={handleUnresolvedButtonClick}>Set state to "unresolved"</button>
            {/* <button onClick={handleResolvedButtonClick} disabled={notLeafNode || currentNodeState === "resolved"}> */}
            <button onClick={handleResolvedButtonClick}>Set state to "resolved"</button>
            {/* <button onClick={handleLaterButtonClick} disabled={notLeafNode || currentNodeState === "later"}> */}
            <button onClick={handleLaterButtonClick}>Set state to "later"</button>
        </div>
    );
}
