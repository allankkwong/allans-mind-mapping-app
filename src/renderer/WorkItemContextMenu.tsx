import { useState } from "react";
import {
    ContextMenu,
    ContextMenuContent,
    ContextMenuGroup,
    ContextMenuItem,
    ContextMenuSeparator,
} from "@/components/ui/context-menu";

import { usePlanningAppStore } from "./store/store.ts";
import type { WorkItemNode } from "../types/workItemNode.ts";
import { CurrentStatus } from "@/types/currentStatus.ts";
import { addAdjacentNodesToDataObj, showOwnSubtreeOnly } from "./utils/addAdjacentNodesToDataObj.ts";
import { configureGraphElements, setNodesBackgroundColor } from "@/renderer/utils/configureGraphElements.ts";

type ContextMenuProps = {
    isNodeContextMenuOpen: boolean;
    rightClickedNode: WorkItemNode | null;
    event: React.MouseEvent | null;
    paneRef: React.RefObject<HTMLDivElement | null>;
    onOpenChange: (open: boolean) => void;
    setRightClickedNode: (value: React.SetStateAction<WorkItemNode | null>) => void;
    setEvent: (value: React.SetStateAction<React.MouseEvent | null>) => void;
};

export function WorkItemContextMenu({
    isNodeContextMenuOpen,
    rightClickedNode,
    event,
    paneRef,
    onOpenChange,
    setRightClickedNode,
    setEvent,
}: ContextMenuProps) {
    const [top, setTop] = useState<number | null>(null);
    const [left, setLeft] = useState<number | null>(null);

    function handleRef(contextMenu: HTMLDivElement | null) {
        if (!isNodeContextMenuOpen || !contextMenu || !event || !paneRef.current) {
            return;
        }

        // This replicates Base UI's sideOffset default of -5
        // This is necessary since we are overriding Base UI's default positioning behaviour
        //  by setting top and left attributes in style props
        // The reason for overriding Base UI's default positioning behaviour is that
        //  we didn't supply a ContextMenuTrigger in our component, which causes Base UI to
        //  always position the ContextMenu on the top left corner of the viewport
        const SIDE_OFFSET = -5;

        const pane = paneRef.current.getBoundingClientRect();

        const bottomEdge = Math.min(window.innerHeight, pane.bottom);
        const distanceToBottomEdge = bottomEdge - event.clientY;
        if (distanceToBottomEdge <= contextMenu.offsetHeight) {
            setTop(event.clientY - contextMenu.offsetHeight + SIDE_OFFSET);
        } else {
            setTop(event.clientY + SIDE_OFFSET);
        }

        const rightEdge = Math.min(window.innerWidth, pane.right);
        const distanceToRightEdge = rightEdge - event.clientX;
        if (distanceToRightEdge <= contextMenu.offsetWidth) {
            setLeft(event.clientX - contextMenu.offsetWidth + SIDE_OFFSET);
        } else {
            setLeft(event.clientX + SIDE_OFFSET);
        }
    }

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
                if (!open) {
                    setRightClickedNode(null);
                    setEvent(null);
                    setTop(null);
                    setLeft(null);
                }
            }}
        >
            <ContextMenuContent
                ref={handleRef}
                className="fixed w-48"
                style={{
                    top: `${top}px`,
                    left: `${left}px`,
                }}
                alignOffset={0}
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
