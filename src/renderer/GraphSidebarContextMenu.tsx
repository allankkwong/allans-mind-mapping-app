import { RefObject, useState } from "react";
import {
    ContextMenu,
    ContextMenuContent,
    ContextMenuGroup,
    ContextMenuItem,
    ContextMenuShortcut,
} from "@/components/ui/context-menu";

import { usePlanningAppStore } from "./store/planningAppStore.ts";
import { adjustBaseUISideOffset } from "./utils/adjustBaseUISideOffset.ts";
import { ContextMenuRootChangeEventDetails } from "@base-ui/react";

type GraphSidebarContextMenuProps = {
    isContextMenuOpen: boolean;
    selectedGraphId: string | null;
    event: React.MouseEvent | null;
    setContextMenuOpen: (open: boolean) => void;
    setEvent: (value: React.SetStateAction<React.MouseEvent | null>) => void;
    isCreatedByMouseClickRef: RefObject<boolean | null>;
    setSelectedGraphId: (value: React.SetStateAction<string | null>) => void;
};

export function GraphSidebarContextMenu({
    isContextMenuOpen,
    selectedGraphId,
    event,
    setContextMenuOpen,
    setEvent,
    isCreatedByMouseClickRef,
    setSelectedGraphId,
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

    function handleClickRenameButton() {
        usePlanningAppStore.setState({ renamingExistingGraphId: selectedGraphId });
        isCreatedByMouseClickRef.current = true;
    }

    function handleOpenChange(open: boolean, eventDetails: ContextMenuRootChangeEventDetails): void {
        setContextMenuOpen(open);
        if (!open) {
            setEvent(null);
            setTop(null);
            setLeft(null);
            if (
                eventDetails.reason === "outside-press" ||
                eventDetails.reason === "focus-out" ||
                eventDetails.reason === "escape-key" ||
                eventDetails.reason === "list-navigation"
            ) {
                setSelectedGraphId(null);
            }
        }
    }

    return (
        <ContextMenu open={isContextMenuOpen} onOpenChange={handleOpenChange}>
            <ContextMenuContent
                ref={handleRef}
                className="fixed w-max max-w-screen"
                style={{
                    top: `${top}px`,
                    left: `${left}px`,
                }}
            >
                <ContextMenuGroup>
                    <ContextMenuItem onClick={handleClickRenameButton}>
                        Rename
                        <ContextMenuShortcut>F2</ContextMenuShortcut>
                    </ContextMenuItem>
                    <ContextMenuItem
                        onClick={() => usePlanningAppStore.setState({ isGraphDeleteAlertDialogOpen: true })}
                    >
                        Delete
                        <ContextMenuShortcut>Del</ContextMenuShortcut>
                    </ContextMenuItem>
                </ContextMenuGroup>
            </ContextMenuContent>
        </ContextMenu>
    );
}
