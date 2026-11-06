import { useShallow } from "zustand/react/shallow";
import { useReactFlow } from "@xyflow/react";

import { usePlanningAppStore } from "./store/store.ts";
import type { WorkItemNode } from "../types/workItemNode.ts";
import type { PlanningAppState } from "./store/store.ts";
import { CurrentStatus } from "@/types/currentStatus.ts";
import { ContextMenuItem } from "./ContextMenuItem.tsx";
import { setWorkItemCurrentStatus } from "@/renderer/utils/setWorkItemCurrentStatus.ts";
import { isLeafNode } from "./utils/isLeafNode.ts";
import { addAdjacentNodesToDataObj, hideAllAncestors } from "./utils/addAdjacentNodesToDataObj.ts";

const selector = (state: PlanningAppState) => ({
    edges: state.edges,
    deleteNode: state.deleteNode,
    updateNodeContent: state.updateNodeContent,
    updateLayout: state.updateLayout,
});

type ContextMenuProps = {
    rightClickedNode: WorkItemNode;
    top: number;
    left: number;
    right: number;
    bottom: number;
};

export function WorkItemContextMenu({ rightClickedNode, top, left, right, bottom }: ContextMenuProps) {
    const { getNode, deleteElements } = useReactFlow();
    const { edges, deleteNode, updateNodeContent, updateLayout } = usePlanningAppStore(useShallow(selector));

    // const duplicateNode = useCallback(() => {
    //     const originalNode = getNode(id);

    //     const newNode: WorkItemNode = {
    //         id: "1000", // TODO: update to something always unique
    //         data: { label: originalNode.data.label, currentStatus: CurrentStatus.UNRESOLVED },
    //         position: { x: 0, y: 0 },
    //     };

    //     updateLayout([...nodes, newNode], edges);
    // }, [id, getNode]);

    function handleDeleteNode(): void {
        deleteNode(rightClickedNode.id);
    }

    // check if currentNode is a leaf node or not
    const currentNodeStatus = rightClickedNode.data.currentStatus;
    const notLeafNode: boolean = !isLeafNode(edges, rightClickedNode.id);

    function handleUnresolvedButtonClick() {
        // setWorkItemCurrentStatus(
        //     rightClickedNode,
        //     CurrentStatus.UNRESOLVED,
        //     usePlanningAppStore.getState().nodes,
        //     usePlanningAppStore.getState().edges,
        // );
        // updateLayout(usePlanningAppStore.getState().nodes, usePlanningAppStore.getState().edges);
        updateNodeContent(
            rightClickedNode,
            rightClickedNode.data.label,
            rightClickedNode.data.notes,
            CurrentStatus.UNRESOLVED,
        );
    }
    function handleResolvedButtonClick() {
        // setWorkItemCurrentStatus(
        //     rightClickedNode,
        //     CurrentStatus.RESOLVED,
        //     usePlanningAppStore.getState().nodes,
        //     usePlanningAppStore.getState().edges,
        // );
        // updateLayout(usePlanningAppStore.getState().nodes, usePlanningAppStore.getState().edges);
        updateNodeContent(
            rightClickedNode,
            rightClickedNode.data.label,
            rightClickedNode.data.notes,
            CurrentStatus.RESOLVED,
        );
    }
    // function handleLaterButtonClick() {
    //     setWorkItemCurrentStatus(
    //         rightClickedNode,
    //         CurrentStatus.LATER,
    //         usePlanningAppStore.getState().nodes,
    //         usePlanningAppStore.getState().edges,
    //     );
    //     updateLayout(usePlanningAppStore.getState().nodes, usePlanningAppStore.getState().edges);
    // }

    function handleHideAllAncestors() {
        const newNodes = usePlanningAppStore.getState().nodes;
        const newEdges = usePlanningAppStore.getState().edges;
        addAdjacentNodesToDataObj(newNodes, newEdges);
        hideAllAncestors(rightClickedNode, true);
        updateLayout();
    }

    // TODO:
    // consider using shadcn DropdownMenu: https://ui.shadcn.com/docs/components/base/dropdown-menu
    // Controlled Dropdown Menu: https://base-ui.com/react/components/menu#controlled-mode-with-multiple-triggers
    return (
        <div style={{ top, left, right, bottom }} className="context-menu">
            {/* {<ContextMenuItem onClick={duplicateNode} disabled={false} buttonText={"duplicate"}></ContextMenuItem>} */}
            <ContextMenuItem onClick={handleDeleteNode} disabled={false} buttonText={"Delete"}></ContextMenuItem>
            <ContextMenuItem
                onClick={handleUnresolvedButtonClick}
                disabled={currentNodeStatus === CurrentStatus.UNRESOLVED}
                buttonText={"Set state to UNRESOLVED"}
            ></ContextMenuItem>
            <ContextMenuItem
                onClick={handleResolvedButtonClick}
                disabled={currentNodeStatus === CurrentStatus.RESOLVED}
                buttonText={"Set state to RESOLVED"}
            ></ContextMenuItem>
            {/* <ContextMenuItem
                onClick={handleLaterButtonClick}
                disabled={notLeafNode || currentNodeStatus === CurrentStatus.LATER}
                buttonText={"Set state to LATER"}
            ></ContextMenuItem> */}
            <ContextMenuItem
                onClick={handleHideAllAncestors}
                disabled={false}
                buttonText={"Hide all ancestors"}
            ></ContextMenuItem>
            {/* <ContextMenuItem onClick={} disabled={false} buttonText={"Hide all desecendents"}></ContextMenuItem> */}
        </div>
    );
}
