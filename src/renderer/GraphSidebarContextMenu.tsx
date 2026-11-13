import {
    ContextMenu,
    ContextMenuContent,
    ContextMenuGroup,
    ContextMenuItem,
    ContextMenuShortcut,
} from "@/components/ui/context-menu";

import { usePlanningAppStore } from "./store/store.ts";

type GraphSidebarContextMenuProps = {
    isContextMenuOpen: boolean;
    rightClickedGraphId: string | null;
    top: number;
    left: number;
    onOpenChange: (open: boolean) => void;
    setRightClickedGraphId: (value: React.SetStateAction<string | null>) => void;
    setTop: (value: React.SetStateAction<number>) => void;
    setLeft: (value: React.SetStateAction<number>) => void;
    setRenamingExistingGraphId: (value: React.SetStateAction<string | null>) => void;
};

export function GraphSidebarContextMenu({
    isContextMenuOpen,
    rightClickedGraphId,
    top,
    left,
    onOpenChange,
    setRightClickedGraphId,
    setTop,
    setLeft,
    setRenamingExistingGraphId,
}: GraphSidebarContextMenuProps) {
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
                    setTop(0);
                    setLeft(0);
                }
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
                    <ContextMenuItem onClick={() => setRenamingExistingGraphId(rightClickedGraphId)}>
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
