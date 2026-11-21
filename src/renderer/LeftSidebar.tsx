import { useState, useRef, useEffect } from "react";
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
import { useHotkeys, useHotkeysContext } from "react-hotkeys-hook";
import { Key } from "@/types/key.ts";
import { Scope } from "@/types/scope.ts";

function selector(state: PlanningAppState) {
    return {
        activeGraphId: state.activeGraphId,
        graphs: state.graphs,
    };
}

type GraphOnSidebar = {
    id: string;
    title: string;
    isFocused: boolean;
};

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

    // --------------------------------------------------------------------------------------------------
    function handlePressF2() {
        const activeGraph = graphs.find((graph) => graph.id === activeGraphId);
        if (activeGraph === undefined) {
            throw new Error("ERROR in LeftSidebar.tsx: activeGraph === undefined when handlePressF2() is called.");
        }
        setRenamingExistingGraphId(activeGraph.id);
        isCreatedByMouseClickRef.current = false;
    }
    useHotkeys(Key.F2, handlePressF2, { scopes: Scope.LeftSidebar });

    // --------------------------------------------------------------------------------------------------
    function handlePressDelete() {
        const activeGraph = graphs.find((graph) => graph.id === activeGraphId);
        if (activeGraph === undefined) {
            throw new Error("ERROR in LeftSidebar.tsx: activeGraph === undefined when handlePressDelete() is called.");
        }
        usePlanningAppStore.getState().deleteGraph(activeGraph.id);
    }
    useHotkeys(Key.Delete, handlePressDelete, { scopes: Scope.LeftSidebar });

    // --------------------------------------------------------------------------------------------------
    const { open, setOpen } = useSidebar();
    const { enableScope, disableScope } = useHotkeysContext();

    useEffect(() => {
        if (open) {
            enableScope(Scope.LeftSidebar);
            disableScope(Scope.Graph);
        } else {
            enableScope(Scope.Graph);
            disableScope(Scope.LeftSidebar);
        }
    }, [open, disableScope, enableScope]);

    // --------------------------------------------------------------------------------------------------
    function handlePressCtrlN() {
        setOpen(true); // if user pressed Ctrl + N while LeftSidebar is collapsed, open LeftSidebar to allow user create the graph title
        setEditingNewGraphTitle(true);
    }
    useHotkeys("ctrl+n", handlePressCtrlN);

    // --------------------------------------------------------------------------------------------------
    // const initMap: GraphOnSidebar[] = graphs.map((graph) => ({
    //     id: graph.id,
    //     title: graph.title,
    //     isFocused: false,
    // }));
    const initMap = new Map<string, GraphOnSidebar>();
    for (const graph of graphs) {
        initMap.set(graph.id, {
            id: graph.id,
            title: graph.title,
            isFocused: false,
        });
    }

    const [graphsOnSidebarMap, setGraphsOnSidebarMap] = useState<Map<string, GraphOnSidebar>>(initMap);
    // function handlePressArrowKeys() {
    //     graphs;
    // }
    // useHotkeys(Key.ArrowUp);

    function handlePressArrowDown() {
        const graphOnFocus = graphsOnSidebarMap.values().find((graph) => graph.isFocused);
        if (graphOnFocus === undefined) {
            // set the first graph on the sidebar's list to isFocused
            const oldFirstGraph = graphsOnSidebarMap.get(graphs[0].id) as GraphOnSidebar;
            const newFirstGraph: GraphOnSidebar = {
                ...oldFirstGraph,
                isFocused: true,
            };

            const newMap = new Map<string, GraphOnSidebar>(graphsOnSidebarMap);
            newMap.set(graphs[0].id, newFirstGraph);
            setGraphsOnSidebarMap(newMap);
        }
    }
    useHotkeys(Key.ArrowDown, handlePressArrowDown, { scopes: Scope.LeftSidebar });

    // function handleRef(buttonElement: HTMLButtonElement | null) {
    //     if (buttonElement === null) {
    //         return;
    //     }
    //     const graph = graphId;
    //     // if graph.isFocused: set data-focused to true
    //     // else: false
    // }
    // function getStyle(graphId: string) {
    //     const graph = graphsOnSidebarMap.get(graphId);
    //     if (graph === undefined) {
    //         return;
    //     }

    //     if (graph.isFocused) {
    //         return "data-focused"
    //     }
    // }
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
                                    setEditingNewGraphTitle={setEditingNewGraphTitle}
                                    addGraphButtonRef={addGraphButtonRef}
                                />
                            )}
                            {graphs.map((graph) => {
                                // TODO: add functionality to allow user navigate through the list of tasks by arrow keys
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
                                                className="data-focused:bg-sidebar-accent data-focused:font-medium data-focused:text-sidebar-accent-foreground"
                                                ref={(buttonElement: HTMLButtonElement | null) => {
                                                    if (buttonElement === null) {
                                                        return;
                                                    }
                                                    const graphOnMap = graphsOnSidebarMap.get(graph.id);
                                                    if (graphOnMap === undefined) {
                                                        return;
                                                    }

                                                    buttonElement.dataset.focused = String(graphOnMap.isFocused);
                                                }}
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
