import { useShallow } from "zustand/react/shallow";
import {
    ContextMenu,
    ContextMenuContent,
    ContextMenuGroup,
    ContextMenuItem,
    ContextMenuSeparator,
} from "@/components/ui/context-menu";

import { usePlanningAppStore } from "./store/store.ts";
import type { WorkItemNode } from "../types/workItemNode.ts";
import type { PlanningAppState } from "./store/store.ts";
import { CurrentStatus } from "@/types/currentStatus.ts";
// import { ContextMenuItem } from "./ContextMenuItem.tsx";
import { isLeafNode } from "./utils/isLeafNode.ts";
import { addAdjacentNodesToDataObj, showOwnSubtreeOnly } from "./utils/addAdjacentNodesToDataObj.ts";
import { configureGraphElements, setNodesBackgroundColor } from "@/renderer/utils/configureGraphElements.ts";

type ContextMenuProps = {
    isNodeContextMenuOpen: boolean;
    rightClickedNode: WorkItemNode | null;
    top: number;
    left: number;
    onOpenChange: (open: boolean) => void;
    setRightClickedNode: (value: React.SetStateAction<WorkItemNode | null>) => void;
    setTop: (value: React.SetStateAction<number>) => void;
    setLeft: (value: React.SetStateAction<number>) => void;
};

export function WorkItemContextMenu({
    isNodeContextMenuOpen,
    rightClickedNode,
    top,
    left,
    onOpenChange,
    setRightClickedNode,
    setTop,
    setLeft,
}: ContextMenuProps) {
    // const duplicateNode = useCallback(() => {
    //     const originalNode = getNode(id);

    //     const newNode: WorkItemNode = {
    //         id: "1000", // TODO: update to something always unique
    //         data: { label: originalNode.data.label, currentStatus: CurrentStatus.UNRESOLVED },
    //         position: { x: 0, y: 0 },
    //     };

    //     updateLayout([...nodes, newNode], edges);
    // }, [id, getNode]);

    function handleDeleteNode(rightClickedNode: WorkItemNode | null): void {
        if (rightClickedNode === null) {
            throw new Error("ERROR: handleDeleteNode() should not be executed when rightClickedNode is null");
        }
        usePlanningAppStore.getState().deleteNode(rightClickedNode.id);
    }

    // check if currentNode is a leaf node or not
    // const currentNodeStatus = rightClickedNode.data.currentStatus;
    // const notLeafNode: boolean = !isLeafNode(edges, rightClickedNode.id);

    function handleUnresolvedButtonClick(rightClickedNode: WorkItemNode | null) {
        if (rightClickedNode === null) {
            throw new Error(
                "ERROR: handleUnresolvedButtonClick() should not be executed when rightClickedNode is null",
            );
        }
        // setWorkItemCurrentStatus(
        //     rightClickedNode,
        //     CurrentStatus.UNRESOLVED,
        //     usePlanningAppStore.getState().nodes,
        //     usePlanningAppStore.getState().edges,
        // );
        // updateLayout(usePlanningAppStore.getState().nodes, usePlanningAppStore.getState().edges);
        usePlanningAppStore
            .getState()
            .updateNodeContent(
                rightClickedNode,
                rightClickedNode.data.label,
                rightClickedNode.data.notes,
                CurrentStatus.UNRESOLVED,
            );
    }
    function handleResolvedButtonClick(rightClickedNode: WorkItemNode | null) {
        if (rightClickedNode === null) {
            throw new Error("ERROR: handleResolvedButtonClick() should not be executed when rightClickedNode is null");
        }
        usePlanningAppStore
            .getState()
            .updateNodeContent(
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

    function handleHideAllAncestors(rightClickedNode: WorkItemNode | null) {
        if (rightClickedNode === null) {
            throw new Error("ERROR: handleHideAllAncestors() should not be executed when rightClickedNode is null");
        }
        // FIXME:
        const currentNodes = usePlanningAppStore.getState().nodes;
        const currentEdges = usePlanningAppStore.getState().edges;
        let newNodes = addAdjacentNodesToDataObj(currentNodes, currentEdges);
        showOwnSubtreeOnly(rightClickedNode, newNodes, true);

        const state = usePlanningAppStore.getState();
        newNodes = configureGraphElements(newNodes, state.edges, state.settings.direction, true);
        newNodes = setNodesBackgroundColor(newNodes, state.settings.isApplyColor);

        usePlanningAppStore.setState({
            nodes: newNodes,
        });
    }

    return (
        <ContextMenu
            open={isNodeContextMenuOpen}
            onOpenChange={(open) => {
                onOpenChange(open);
                setRightClickedNode(null);
                setTop(0);
                setLeft(0);
            }}
        >
            <ContextMenuContent
                className="fixed w-48"
                style={{
                    top: `${top}px`,
                    left: `${left}px`,
                }}
            >
                <ContextMenuGroup>
                    <ContextMenuItem onClick={() => handleDeleteNode(rightClickedNode)}>Delete</ContextMenuItem>
                </ContextMenuGroup>

                <ContextMenuSeparator />
                <ContextMenuGroup>
                    <ContextMenuItem onClick={() => handleUnresolvedButtonClick(rightClickedNode)}>
                        Set state to UNRESOLVED
                    </ContextMenuItem>
                    <ContextMenuItem onClick={() => handleResolvedButtonClick}>Set state to RESOLVED</ContextMenuItem>
                </ContextMenuGroup>

                <ContextMenuSeparator />
                <ContextMenuGroup>
                    <ContextMenuItem onClick={() => handleHideAllAncestors(rightClickedNode)}>
                        Hide all ancestors
                    </ContextMenuItem>
                </ContextMenuGroup>
            </ContextMenuContent>
        </ContextMenu>
    );
}
