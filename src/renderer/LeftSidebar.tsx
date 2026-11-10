import { useEffect, useState, useRef } from "react";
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
    const [isNamingNewGraph, setNamingNewGraph] = useState<boolean>(false);
    const addGraphButtonRef = useRef<HTMLButtonElement | null>(null);

    const [isContextMenuOpen, setContextMenuOpen] = useState<boolean>(false);
    const [rightClickedGraphId, setRightClickedGraphId] = useState<string | null>(null);
    const [renamingExistingGraphId, setRenamingExistingGraphId] = useState<string | null>(null);
    const { activeGraphId, graphs } = usePlanningAppStore(useShallow(selector));

    function handleClickSwitchGraph(graphId: string): void {
        usePlanningAppStore.setState({ activeGraphId: graphId });
    }

    function handleRightClickGraphMenuItem(e: React.MouseEvent, graphId: string): void {
        // Prevent native context menu from showing
        e.preventDefault();

        // open context menu for that item
        setContextMenuOpen(true);
        setRightClickedGraphId(graphId);
    }

    useEffect(() => {
        function handleKeyDownEvent(e: KeyboardEvent): void {
            const activeGraph = graphs.find((graph) => graph.id === activeGraphId);
            if (activeGraph !== undefined) {
                switch (e.key) {
                    case "F2": {
                        setRenamingExistingGraphId(activeGraph.id);
                        break;
                    }
                    case "Delete": {
                        usePlanningAppStore.getState().deleteGraph(activeGraph.id);
                        break;
                    }
                }
            }
        }

        const controller = new AbortController();
        const options = { signal: controller.signal };
        window.addEventListener("keydown", handleKeyDownEvent, options);

        return () => controller.abort();
    }, [graphs, activeGraphId]);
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
                        <SidebarGroupAction ref={addGraphButtonRef} onClick={() => setNamingNewGraph(true)}>
                            <Plus /> <span className="sr-only">Add Project</span>
                        </SidebarGroupAction>
                        <SidebarMenu>
                            {isNamingNewGraph && (
                                <NewGraphNameInput
                                    isNamingNewGraph={isNamingNewGraph}
                                    setNamingNewGraph={setNamingNewGraph}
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
                                                <span>{graph.name}</span>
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
                onOpenChange={setContextMenuOpen}
                setRightClickedGraphId={setRightClickedGraphId}
                setRenamingExistingGraphId={setRenamingExistingGraphId}
            />
        </>
    );
}
