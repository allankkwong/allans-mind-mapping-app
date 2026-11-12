import { useEffect, useState, useRef, useEffectEvent } from "react";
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
} from "@/components/ui/sidebar";
import { useShallow } from "zustand/react/shallow";

import { usePlanningAppStore, type PlanningAppState } from "./store/store.ts";
import { NewGraphNameInput } from "./NewGraphNameInput.tsx";
import { GraphRenameInput } from "./GraphRenameInput.tsx";
import { GraphSidebarContextMenu } from "./GraphSidebarContextMenu.tsx";

function selector(state: PlanningAppState) {
    return {
        activeGraphId: state.activeGraphId,
        graphs: state.graphs,
    };
}

export function LeftSidebar() {
    const [isEditingNewGraphTitle, setEditingNewGraphTitle] = useState<boolean>(false);
    const addGraphButtonRef = useRef<HTMLButtonElement | null>(null);

    const [isContextMenuOpen, setContextMenuOpen] = useState<boolean>(false);
    const [rightClickedGraphId, setRightClickedGraphId] = useState<string | null>(null);
    const [top, setTop] = useState<number>(0);
    const [left, setLeft] = useState<number>(0);
    const [renamingExistingGraphId, setRenamingExistingGraphId] = useState<string | null>(null);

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
        setTop(e.clientY);
        setLeft(e.clientX);
    }

    const handlePressF2Key = useEffectEvent((e: KeyboardEvent) => {
        const activeGraph = graphs.find((graph) => graph.id === activeGraphId);
        if (activeGraph === undefined) {
            return;
        }

        if (e.key === "F2") {
            setRenamingExistingGraphId(activeGraph.id);
        }
    });

    const handlePressDeleteKey = useEffectEvent((e: KeyboardEvent) => {
        const activeGraph = graphs.find((graph) => graph.id === activeGraphId);
        if (activeGraph === undefined) {
            return;
        }

        const isEditingExistingGraphTitle = renamingExistingGraphId === activeGraphId;
        if (e.key === "Delete" && !isEditingNewGraphTitle && !isEditingExistingGraphTitle) {
            // Don't delete graph if user pressed Delete key while editing graph title
            usePlanningAppStore.getState().deleteGraph(activeGraph.id);
        }
    });

    useEffect(() => {
        const controller = new AbortController();
        const options = { signal: controller.signal };
        window.addEventListener("keydown", handlePressF2Key, options);
        window.addEventListener("keydown", handlePressDeleteKey, options);

        return () => controller.abort();
    }, []);
    return (
        <>
            <Sidebar collapsible="offcanvas" className="border-r">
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
                                    setNamingNewGraph={setEditingNewGraphTitle}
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
                top={top}
                left={left}
                onOpenChange={setContextMenuOpen}
                setRightClickedGraphId={setRightClickedGraphId}
                setTop={setTop}
                setLeft={setLeft}
                setRenamingExistingGraphId={setRenamingExistingGraphId}
            />
        </>
    );
}
