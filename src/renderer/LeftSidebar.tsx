import { useState, useRef } from "react";
import { ChevronsUpDown, GalleryVerticalEnd, Plus } from "lucide-react";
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
    useSidebar,
} from "@/components/ui/sidebar";
import { useShallow } from "zustand/react/shallow";

import { usePlanningAppStore, type PlanningAppState } from "./store/store.ts";
import { NewGraphNameInput } from "./NewGraphNameInput.tsx";
import { GraphRenameInput } from "./GraphRenameInput.tsx";
import { GraphSidebarContextMenu } from "./GraphSidebarContextMenu.tsx";
import { useHotkeys } from "react-hotkeys-hook";
import { Key } from "@/types/key.ts";
import { Scope } from "@/types/scope.ts";

function selector(state: PlanningAppState) {
    return {
        activeGraphId: state.activeGraphId,
        graphs: state.graphs,
    };
}

export function LeftSidebar() {
    const [isEditingNewGraphTitle, setEditingNewGraphTitle] = useState<boolean>(false);
    const addGraphButtonRef = useRef<HTMLButtonElement>(null);

    const [isContextMenuOpen, setContextMenuOpen] = useState<boolean>(false);
    const [rightClickedGraphId, setRightClickedGraphId] = useState<string | null>(null);
    const [event, setEvent] = useState<React.MouseEvent | null>(null);
    const [renamingExistingGraphId, setRenamingExistingGraphId] = useState<string | null>(null);
    const isCreatedByMouseClickRef = useRef<boolean>(null);

    const { activeGraphId, graphs } = usePlanningAppStore(useShallow(selector));

    function handleClickSwitchGraph(graphId: string): void {
        usePlanningAppStore.getState().switchGraph(graphId);
    }

    function handleRightClickGraphMenuItem(e: React.MouseEvent, graphId: string): void {
        // Prevent native context menu from showing
        e.preventDefault();

        // open context menu for that item
        setContextMenuOpen(true);
        setRightClickedGraphId(graphId);
        setEvent(e);
    }

    function handleKeyDown(e: React.KeyboardEvent) {
        if (e.key === "F2") {
            e.preventDefault();
            const activeGraph = graphs.find((graph) => graph.id === activeGraphId);
            if (activeGraph === undefined) {
                return;
            }
            setRenamingExistingGraphId(activeGraph.id);
            isCreatedByMouseClickRef.current = false;
        } else if (e.key === "Delete") {
            const isEditingExistingGraphTitle = renamingExistingGraphId === activeGraphId;

            if (isEditingNewGraphTitle || isEditingExistingGraphTitle) {
                // Don't delete graph if user pressed Delete key while editing graph title
                return;
            }
            const activeGraph = graphs.find((graph) => graph.id === activeGraphId);
            if (activeGraph === undefined) {
                return;
            }
            usePlanningAppStore.getState().deleteGraph(activeGraph.id);
        }
    }
    // --------------------------------------------------------------------------------------------------
    const { setOpen } = useSidebar();

    function handlePressCtrlN() {
        setOpen(true); // if user pressed Ctrl + N while LeftSidebar is collapsed, open LeftSidebar to allow user create the graph title
        setEditingNewGraphTitle(true);
    }
    useHotkeys("ctrl+n", handlePressCtrlN);

    return (
        <>
            <Sidebar collapsible="offcanvas" className="border-r" onKeyDown={handleKeyDown}>
                {/* Workspace header */}
                <SidebarHeader>
                    <SidebarMenu>
                        <SidebarMenuItem>
                            <SidebarMenuButton size="lg" className="h-12" tooltip="Acme Inc">
                                <div className="flex aspect-square size-10 items-center justify-center rounded-xl bg-blue-600 text-white">
                                    <GalleryVerticalEnd className="size-5" />
                                </div>

                                <div className="grid flex-1 text-left text-sm leading-tight">
                                    <span className="truncate font-semibold">Acme Inc</span>
                                    <span className="truncate text-xs">Enterprise</span>
                                </div>

                                <ChevronsUpDown className="ml-auto size-4" />
                            </SidebarMenuButton>
                        </SidebarMenuItem>
                    </SidebarMenu>
                </SidebarHeader>

                {/* Main navigation */}
                <SidebarContent>
                    <SidebarGroup>
                        <SidebarGroupLabel>Mind Maps</SidebarGroupLabel>
                        <SidebarGroupAction ref={addGraphButtonRef} onClick={() => setEditingNewGraphTitle(true)}>
                            <Plus /> <span className="sr-only">Add Project</span>
                        </SidebarGroupAction>
                        <SidebarMenu>
                            {isEditingNewGraphTitle && (
                                <NewGraphNameInput
                                    setEditingNewGraphTitle={setEditingNewGraphTitle}
                                    addGraphButtonRef={addGraphButtonRef}
                                />
                            )}
                            {graphs.map((graph) => {
                                return (
                                    <SidebarMenuItem key={graph.id}>
                                        {renamingExistingGraphId === graph.id ? (
                                            <GraphRenameInput
                                                renamingExistingGraphId={renamingExistingGraphId}
                                                setRenamingExistingGraphId={setRenamingExistingGraphId}
                                                isCreatedByMouseClickRef={isCreatedByMouseClickRef}
                                            />
                                        ) : (
                                            <SidebarMenuButton
                                                onClick={() => handleClickSwitchGraph(graph.id)}
                                                onContextMenu={(e: React.MouseEvent) =>
                                                    handleRightClickGraphMenuItem(e, graph.id)
                                                }
                                                type="button"
                                                isActive={graph.id === activeGraphId}
                                            >
                                                <span>{graph.title}</span>
                                            </SidebarMenuButton>
                                        )}
                                    </SidebarMenuItem>
                                );
                            })}
                        </SidebarMenu>
                    </SidebarGroup>
                </SidebarContent>
            </Sidebar>
            <GraphSidebarContextMenu
                isContextMenuOpen={isContextMenuOpen}
                rightClickedGraphId={rightClickedGraphId}
                event={event}
                setContextMenuOpen={setContextMenuOpen}
                setRightClickedGraphId={setRightClickedGraphId}
                setEvent={setEvent}
                setRenamingExistingGraphId={setRenamingExistingGraphId}
                isCreatedByMouseClickRef={isCreatedByMouseClickRef}
            />
        </>
    );
}
