import { RefObject, useState } from "react";
import {
    ContextMenu,
    ContextMenuContent,
    ContextMenuGroup,
    ContextMenuItem,
    ContextMenuShortcut,
} from "@/components/ui/context-menu";

import { usePlanningAppStore } from "./store/store.ts";
import { adjustBaseUISideOffset } from "./utils/adjustBaseUISideOffset.ts";

type GraphSidebarContextMenuProps = {
    isContextMenuOpen: boolean;
    rightClickedGraphId: string | null;
    event: React.MouseEvent | null;
    onOpenChange: (open: boolean) => void;
    setRightClickedGraphId: (value: React.SetStateAction<string | null>) => void;
    setRenamingExistingGraphId: (value: React.SetStateAction<string | null>) => void;
    setEvent: (value: React.SetStateAction<React.MouseEvent | null>) => void;
    isCreatedByMouseClickRef: RefObject<boolean | null>;
};

export function GraphSidebarContextMenu({
    isContextMenuOpen,
    rightClickedGraphId,
    event,
    onOpenChange,
    setRightClickedGraphId,
    setRenamingExistingGraphId,
    setEvent,
    isCreatedByMouseClickRef,
}: GraphSidebarContextMenuProps) {
    const [top, setTop] = useState<number | null>(null);
    const [left, setLeft] = useState<number | null>(null);

    function handleRef(contextMenu: HTMLDivElement | null) {
        if (!isContextMenuOpen || !contextMenu || !event) {
            return;
        }

        const bottomEdge = window.innerHeight;
        const distanceToBottomEdge = bottomEdge - event.clientY;
        if (distanceToBottomEdge <= contextMenu.offsetHeight) {
            setTop(adjustBaseUISideOffset(event.clientY - contextMenu.offsetHeight));
        } else {
            setTop(adjustBaseUISideOffset(event.clientY));
        }

        const rightEdge = window.innerWidth;
        const distanceToRightEdge = rightEdge - event.clientX;
        if (distanceToRightEdge <= contextMenu.offsetWidth) {
            setLeft(adjustBaseUISideOffset(event.clientX - contextMenu.offsetWidth));
        } else {
            setLeft(adjustBaseUISideOffset(event.clientX));
        }
    }

    function handleDeleteGraph(rightClickedGraphId: string | null): void {
        if (rightClickedGraphId === null) {
            return;
        }

        usePlanningAppStore.getState().deleteGraph(rightClickedGraphId);
    }

    return (
        <ContextMenu
            open={isContextMenuOpen}
            onOpenChange={(open) => {
                onOpenChange(open);
                if (!open) {
                    setRightClickedGraphId(null);
                    setEvent(null);
                    setTop(null);
                    setLeft(null);
                }
            }}
        >
            <ContextMenuContent
                ref={handleRef}
                className="fixed w-max max-w-screen"
                style={{
                    top: `${top}px`,
                    left: `${left}px`,
                }}
            >
                <ContextMenuGroup>
                    <ContextMenuItem
                        onClick={() => {
                            setRenamingExistingGraphId(rightClickedGraphId);
                            isCreatedByMouseClickRef.current = true;
                        }}
                    >
                        Rename
                        <ContextMenuShortcut>F2</ContextMenuShortcut>
                    </ContextMenuItem>
                    <ContextMenuItem onClick={() => handleDeleteGraph(rightClickedGraphId)}>
                        Delete
                        <ContextMenuShortcut>Del</ContextMenuShortcut>
                    </ContextMenuItem>
                </ContextMenuGroup>
            </ContextMenuContent>
        </ContextMenu>
    );
}
