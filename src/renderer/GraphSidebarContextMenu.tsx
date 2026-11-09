import {
    ContextMenu,
    ContextMenuCheckboxItem,
    ContextMenuContent,
    ContextMenuGroup,
    ContextMenuItem,
    ContextMenuLabel,
    ContextMenuRadioGroup,
    ContextMenuRadioItem,
    ContextMenuSeparator,
    ContextMenuShortcut,
    ContextMenuSub,
    ContextMenuSubContent,
    ContextMenuSubTrigger,
    ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
    Sidebar,
    SidebarContent,
    SidebarGroup,
    SidebarGroupLabel,
    SidebarGroupAction,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from "@/components/ui/sidebar";
import { useShallow } from "zustand/react/shallow";

import { usePlanningAppStore, type PlanningAppState } from "./store/store.ts";
import { type Graph } from "@/types/schema.ts";
import { NewGraphNameInput } from "./NewGraphNameInput.tsx";

function selector(state: PlanningAppState) {
    return {
        activeGraphId: state.activeGraphId,
        graphs: state.graphs,
    };
}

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
    function handleClickRename() {
        setRenamingExistingGraphId(rightClickedGraphId);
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
                    <ContextMenuItem onClick={handleClickRename}>
                        Rename
                        <ContextMenuShortcut>F2</ContextMenuShortcut>
                    </ContextMenuItem>
                    <ContextMenuItem>
                        Delete
                        <ContextMenuShortcut>Del</ContextMenuShortcut>
                    </ContextMenuItem>
                </ContextMenuGroup>
            </ContextMenuContent>
        </ContextMenu>
    );
}
