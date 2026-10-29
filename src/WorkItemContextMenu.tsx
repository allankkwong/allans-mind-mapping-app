import { useCallback } from "react";
import { useShallow } from "zustand/react/shallow";
import { useReactFlow } from "@xyflow/react";
import { type Edge } from "@xyflow/react";

import { usePlanningAppStore } from "./renderer/store.ts";
import type { WorkItemNode } from "./types/workItemNode.ts";
import type { PlanningAppState } from "./renderer/store.ts";
import { CurrentStatus } from "@/types/currentStatus.ts";
import { ContextMenuItem } from "./ContextMenuItem.tsx";

const selector = (state: PlanningAppState) => ({
    nodes: state.nodes,
    edges: state.edges,
    setWorkItemCurrentState: state.setWorkItemCurrentStatus,
    updateLayout: state.updateLayout,
    deleteNode: state.deleteNode,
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
    const { nodes, edges, updateLayout, setWorkItemCurrentState, deleteNode } = usePlanningAppStore(
        useShallow(selector),
    );

    const duplicateNode = useCallback(() => {
        const originalNode = getNode(id);

        const newNode: WorkItemNode = {
            id: "1000", // TODO: update to something always unique
            data: { label: originalNode.data.label, currentStatus: CurrentStatus.UNRESOLVED },
            position: { x: 0, y: 0 },
        };

        updateLayout([...nodes, newNode], edges);
    }, [id, getNode]);

    function handleDeleteNode(): void {
        deleteNode(id);
    }

    // check if currentNode is a leaf node or not
    const currentNode = getNode(id);
    const currentNodeState = currentNode.data.currentState;
    const notLeafNode: boolean = !isLeafNode(edges, id);

    function handleUnresolvedButtonClick() {
        setWorkItemCurrentState(currentNode, CurrentStatus.UNRESOLVED);
    }
    function handleResolvedButtonClick() {
        setWorkItemCurrentState(currentNode, CurrentStatus.RESOLVED);
    }
    function handleLaterButtonClick() {
        setWorkItemCurrentState(currentNode, CurrentStatus.LATER);
    }
    return (
        <div style={{ top, left, right, bottom }} className="context-menu" {...props}>
            <ContextMenuItem onClick={duplicateNode} disabled={false} buttonText={"duplicate"}></ContextMenuItem>
            <ContextMenuItem onClick={handleDeleteNode} disabled={false} buttonText={"delete"}></ContextMenuItem>
            <ContextMenuItem
                onClick={handleUnresolvedButtonClick}
                disabled={notLeafNode || currentNodeState === CurrentStatus.UNRESOLVED}
                buttonText={"Set state to UNRESOLVED"}
            ></ContextMenuItem>
            <ContextMenuItem
                onClick={handleResolvedButtonClick}
                disabled={notLeafNode || currentNodeState === CurrentStatus.RESOLVED}
                buttonText={"Set state to RESOLVED"}
            ></ContextMenuItem>
            <ContextMenuItem
                onClick={handleLaterButtonClick}
                disabled={notLeafNode || currentNodeState === CurrentStatus.LATER}
                buttonText={"Set state to LATER"}
            ></ContextMenuItem>
        </div>
    );
}
