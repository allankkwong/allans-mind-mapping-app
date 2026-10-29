import { useCallback } from "react";
import { useShallow } from "zustand/react/shallow";
import { useReactFlow } from "@xyflow/react";
import { type Edge } from "@xyflow/react";

import { usePlanningAppStore } from "./store.ts";
import type { WorkItemNode } from "../types/workItemNode.ts";
import type { PlanningAppState } from "./store.ts";
import { CurrentStatus } from "@/types/currentStatus.ts";
import { ContextMenuItem } from "./ContextMenuItem.tsx";
import { setWorkItemCurrentStatus } from "@/renderer/utils/setWorkItemCurrentStatus.ts";

const selector = (state: PlanningAppState) => ({
    nodes: state.nodes,
    edges: state.edges,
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
    // If arr.find cannot find an element in edges that satisfies the condition, then it returns undefined
    const answer = edges.find((edge) => edge.source === id);
    return answer === undefined;
}

export function WorkItemContextMenu({ id, top, left, right, bottom, ...props }: ContextMenuProps) {
    const { getNode } = useReactFlow();
    const { nodes, edges, updateLayout, deleteNode } = usePlanningAppStore(useShallow(selector));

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
    const currentNode = getNode(id) as WorkItemNode;
    const currentNodeStatus = currentNode.data.currentStatus;
    const notLeafNode: boolean = !isLeafNode(edges, id);

    function handleUnresolvedButtonClick() {
        setWorkItemCurrentStatus(currentNode, CurrentStatus.UNRESOLVED, nodes, edges);
        updateLayout(nodes, edges);
    }
    function handleResolvedButtonClick() {
        setWorkItemCurrentStatus(currentNode, CurrentStatus.RESOLVED, nodes, edges);
        updateLayout(nodes, edges);
    }
    function handleLaterButtonClick() {
        setWorkItemCurrentStatus(currentNode, CurrentStatus.LATER, nodes, edges);
        updateLayout(nodes, edges);
    }

    // TODO:
    // consider using shadcn DropdownMenu: https://ui.shadcn.com/docs/components/base/dropdown-menu
    // Controlled Dropdown Menu: https://base-ui.com/react/components/menu#controlled-mode-with-multiple-triggers
    return (
        <div style={{ top, left, right, bottom }} className="context-menu" {...props}>
            <ContextMenuItem onClick={duplicateNode} disabled={false} buttonText={"duplicate"}></ContextMenuItem>
            <ContextMenuItem onClick={handleDeleteNode} disabled={false} buttonText={"delete"}></ContextMenuItem>
            <ContextMenuItem
                onClick={handleUnresolvedButtonClick}
                disabled={notLeafNode || currentNodeStatus === CurrentStatus.UNRESOLVED}
                buttonText={"Set state to UNRESOLVED"}
            ></ContextMenuItem>
            <ContextMenuItem
                onClick={handleResolvedButtonClick}
                disabled={notLeafNode || currentNodeStatus === CurrentStatus.RESOLVED}
                buttonText={"Set state to RESOLVED"}
            ></ContextMenuItem>
            <ContextMenuItem
                onClick={handleLaterButtonClick}
                disabled={notLeafNode || currentNodeStatus === CurrentStatus.LATER}
                buttonText={"Set state to LATER"}
            ></ContextMenuItem>
        </div>
    );
}
