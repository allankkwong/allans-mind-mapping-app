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
    onOpenChange: (open: boolean) => void;
    setRightClickedGraphId: (value: React.SetStateAction<string | null>) => void;
    setRenamingExistingGraphId: (value: React.SetStateAction<string | null>) => void;
};

export function GraphSidebarContextMenu({
    isContextMenuOpen,
    rightClickedGraphId,
    onOpenChange,
    setRightClickedGraphId,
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
                setRightClickedGraphId(null);
            }}
        >
            <ContextMenuContent className="w-48">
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
