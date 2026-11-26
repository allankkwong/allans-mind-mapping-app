import { useState } from "react";
import {
    ContextMenu,
    ContextMenuContent,
    ContextMenuGroup,
    ContextMenuItem,
    ContextMenuSeparator,
} from "@/components/ui/context-menu";
import { useShallow } from "zustand/react/shallow";

import { usePlanningAppStore, type PlanningAppState } from "./store/planningAppStore.ts";
import { type WorkItemNode } from "@/types/workItemNode.ts";
import { CurrentStatus } from "@/types/currentStatus.ts";
import { addAdjacentNodesToDataObj, showOwnSubtreeOnly } from "./utils/addAdjacentNodesToDataObj.ts";
import { configureGraphElements, setNodesBackgroundColor } from "@/renderer/utils/configureGraphElements.ts";
import { adjustBaseUISideOffset } from "./utils/adjustBaseUISideOffset.ts";
import { isLeafNode } from "./utils/isLeafNode.ts";

function selector(state: PlanningAppState) {
    return {
        edges: state.edges,
    };
}

type ContextMenuProps = {
    isNodeContextMenuOpen: boolean;
    rightClickedNode: WorkItemNode | null;
    event: React.MouseEvent | null;
    paneRef: React.RefObject<HTMLDivElement | null>;
    setNodeContextMenuOpen: (open: boolean) => void;
    setRightClickedNode: (value: React.SetStateAction<WorkItemNode | null>) => void;
    setEvent: (value: React.SetStateAction<React.MouseEvent | null>) => void;
};

// TODO: consider replacing rightClickedNode with SelectedNodes.
// TODO: This will apply the context menu action to ALL selected nodes
export function WorkItemContextMenu({
    isNodeContextMenuOpen,
    rightClickedNode,
    event,
    paneRef,
    setNodeContextMenuOpen,
    setRightClickedNode,
    setEvent,
}: ContextMenuProps) {
    const { edges } = usePlanningAppStore(useShallow(selector));

    const [top, setTop] = useState<number | null>(null);
    const [left, setLeft] = useState<number | null>(null);

    // --------------------------------------------------------------------------------------------------
    function handleRef(contextMenu: HTMLDivElement | null): void {
        if (!isNodeContextMenuOpen || !contextMenu || !event || !paneRef.current) {
            return;
        }

        const pane = paneRef.current.getBoundingClientRect();

        const bottomEdge = Math.min(window.innerHeight, pane.bottom);
        const distanceToBottomEdge = bottomEdge - event.clientY;
        if (distanceToBottomEdge <= contextMenu.offsetHeight) {
            setTop(adjustBaseUISideOffset(event.clientY - contextMenu.offsetHeight));
        } else {
            setTop(adjustBaseUISideOffset(event.clientY));
        }

        const rightEdge = Math.min(window.innerWidth, pane.right);
        const distanceToRightEdge = rightEdge - event.clientX;
        if (distanceToRightEdge <= contextMenu.offsetWidth) {
            setLeft(adjustBaseUISideOffset(event.clientX - contextMenu.offsetWidth));
        } else {
            setLeft(adjustBaseUISideOffset(event.clientX));
        }
    }

    // --------------------------------------------------------------------------------------------------
    function handleDeleteNode(rightClickedNode: WorkItemNode | null): void {
        if (rightClickedNode === null) {
            throw new Error("ERROR: handleDeleteNode() should not be executed when rightClickedNode is null");
        }
        usePlanningAppStore.getState().deleteNode(rightClickedNode.id);
    }

    function handleUnresolvedButtonClick(rightClickedNode: WorkItemNode | null): void {
        if (rightClickedNode === null) {
            throw new Error(
                "ERROR: handleUnresolvedButtonClick() should not be executed when rightClickedNode is null",
            );
        }

        usePlanningAppStore
            .getState()
            .updateNodeContent(
                rightClickedNode,
                rightClickedNode.data.label,
                rightClickedNode.data.notes,
                CurrentStatus.UNRESOLVED,
            );
    }

    function handleResolvedButtonClick(rightClickedNode: WorkItemNode | null): void {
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

    // --------------------------------------------------------------------------------------------------
    const [isHidden, setHidden] = useState<boolean>(false);

    function handleHideAllAncestors(rightClickedNode: WorkItemNode | null): void {
        if (rightClickedNode === null) {
            throw new Error("ERROR: handleHideAllAncestors() should not be executed when rightClickedNode is null");
        }

        const currentNodes = usePlanningAppStore.getState().nodes;
        const currentEdges = usePlanningAppStore.getState().edges;
        addAdjacentNodesToDataObj(currentNodes, currentEdges);
        showOwnSubtreeOnly(rightClickedNode, currentNodes, !isHidden);

        const state = usePlanningAppStore.getState();
        let newNodes = configureGraphElements(currentNodes, state.edges, state.settings.direction, true);
        newNodes = setNodesBackgroundColor(newNodes, state.settings.isApplyColor);

        usePlanningAppStore.setState({ nodes: newNodes });

        setHidden((value) => !value);
    }

    // --------------------------------------------------------------------------------------------------
    function handleOpenChange(open: boolean) {
        setNodeContextMenuOpen(open);
        if (!open) {
            setRightClickedNode(null);
            setEvent(null);
            setTop(null);
            setLeft(null);
        }
    }

    // --------------------------------------------------------------------------------------------------
    function isDisabledHelper() {
        if (rightClickedNode === null) {
            return true;
        } else {
            return !isLeafNode(edges, rightClickedNode.id);
        }
    }
    const isDisabled = isDisabledHelper();

    return (
        <ContextMenu open={isNodeContextMenuOpen} onOpenChange={handleOpenChange}>
            <ContextMenuContent
                ref={handleRef}
                className="fixed w-max max-w-screen"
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
                    <ContextMenuItem
                        disabled={isDisabled}
                        onClick={() => handleUnresolvedButtonClick(rightClickedNode)}
                    >
                        Set state to UNRESOLVED
                    </ContextMenuItem>
                    <ContextMenuItem disabled={isDisabled} onClick={() => handleResolvedButtonClick(rightClickedNode)}>
                        Set state to RESOLVED
                    </ContextMenuItem>
                </ContextMenuGroup>

                <ContextMenuSeparator />
                <ContextMenuGroup>
                    <ContextMenuItem onClick={() => handleHideAllAncestors(rightClickedNode)}>
                        {isHidden ? "Show all ancestors" : "Hide all ancestors"}
                    </ContextMenuItem>
                </ContextMenuGroup>
            </ContextMenuContent>
        </ContextMenu>
    );
}
