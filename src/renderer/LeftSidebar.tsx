import { useState, useRef, useEffect, useEffectEvent, RefObject } from "react";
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
import { useHotkeys, useHotkeysContext } from "react-hotkeys-hook";

import { usePlanningAppStore, type PlanningAppState } from "./store/store.ts";
import { NewGraphNameInput } from "./NewGraphNameInput.tsx";
import { GraphRenameInput } from "./GraphRenameInput.tsx";
import { GraphSidebarContextMenu } from "./GraphSidebarContextMenu.tsx";
import { Key } from "@/types/key.ts";
import { Scope } from "@/types/scope.ts";
import { clickedOutsideDOMElements } from "@/renderer/utils/clickedOutsideDOMElements.ts";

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

type LeftSidebarProps = {
    sidebarTriggerButtonRef: RefObject<HTMLButtonElement | null>;
    handleSidebarOpen: (open: boolean) => void;
};

export function LeftSidebar({ sidebarTriggerButtonRef, handleSidebarOpen }: LeftSidebarProps) {
    const clickTargetRef = useRef<HTMLDivElement>(null);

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

    // useEffect(() => {
    //     // FIXME: This is problematic!!!!
    //     // 1. User might want to work on graph when LeftSidebar is still ON. Colliding keys: Enter, Delete
    //     // 2. When LeftSidebar is still ON and user created new node by mouse clicks,
    //     // it enters Scope.NewConnectedNodeLabelInput and Scope.NewIsolatedNodeLabelInput,
    //     // then when user hits Enter, Scope.NewXXXNodeLabelInput becomes Scope.Graph

    //     if (open) {
    //         enableScope(Scope.LeftSidebar);
    //         disableScope(Scope.Graph);
    //     } else {
    //         // FIXME: handle case where user's click on outside components should enter another Scope instead
    //         // The scope you enable should depend on what your actions lead to
    //         // FIXME: do the same for other components with similar mechanism (has a handleClicksOutsideComponent function)
    //         enableScope(Scope.Graph);
    //         disableScope(Scope.LeftSidebar);
    //     }
    // }, [open, disableScope, enableScope]);

    // --------------------------------------------------------------------------------------------------
    function handlePressCtrlN() {
        // if user pressed Ctrl + N while LeftSidebar is collapsed, open LeftSidebar to allow user create the graph title
        handleSidebarOpen(true);

        setEditingNewGraphTitle(true);
    }
    useHotkeys("ctrl+n", handlePressCtrlN);

    // --------------------------------------------------------------------------------------------------
    const initMap = new Map<string, GraphOnSidebar>();
    for (const graph of graphs) {
        initMap.set(graph.id, {
            id: graph.id,
            title: graph.title,
            isFocused: false,
        });
    }

    const [graphsOnSidebarMap, setGraphsOnSidebarMap] = useState<Map<string, GraphOnSidebar>>(initMap);

    const indexRef = useRef<number>(-1);
    function handlePressArrowKeys(e: KeyboardEvent) {
        if (e.key === Key.ArrowUp) {
            if (indexRef.current === 0) {
                return;
            }
            indexRef.current--;
        } else if (e.key === Key.ArrowDown) {
            if (indexRef.current === graphs.length - 1) {
                return;
            }
            indexRef.current++;
        }

        const newMap = new Map<string, GraphOnSidebar>();
        for (const graph of graphs) {
            newMap.set(graph.id, {
                id: graph.id,
                title: graph.title,
                isFocused: false,
            });
        }

        const oldGraph = graphsOnSidebarMap.get(graphs[indexRef.current].id) as GraphOnSidebar;
        const newGraph: GraphOnSidebar = {
            ...oldGraph,
            isFocused: true,
        };

        newMap.set(graphs[indexRef.current].id, newGraph);
        setGraphsOnSidebarMap(newMap);
    }
    useHotkeys([Key.ArrowUp, Key.ArrowDown].join(", "), handlePressArrowKeys, { scopes: Scope.LeftSidebar });

    // --------------------------------------------------------------------------------------------------
    function handlePressF2() {
        if (indexRef.current === -1) {
            return;
        }
        const currentlyFocusedGraph = graphsOnSidebarMap.get(graphs[indexRef.current].id);

        if (currentlyFocusedGraph === undefined) {
            throw new Error(
                "ERROR in LeftSidebar.tsx: currentlyFocusedGraph === undefined when handlePressF2() is called.",
            );
        }
        setRenamingExistingGraphId(currentlyFocusedGraph.id);
        isCreatedByMouseClickRef.current = false;
    }
    useHotkeys(Key.F2, handlePressF2, { scopes: Scope.LeftSidebar });

    // --------------------------------------------------------------------------------------------------
    function handlePressDelete() {
        // FIXME: This is problematic. User might want to work on graph when LeftSidebar is still ON

        if (indexRef.current === -1) {
            return;
        }

        const currentlyFocusedGraph = graphsOnSidebarMap.get(graphs[indexRef.current].id);
        if (currentlyFocusedGraph === undefined) {
            throw new Error(
                "ERROR in LeftSidebar.tsx: currentlyFocusedGraph === undefined when handlePressDelete() is called.",
            );
        }

        // TODO: the lines below are the same for both pressing Delete Key AND hitting Delete in context menu. After completed, put it in a function instead of copy and paste to there

        // TODO: show dialog to ask user if he wants to keep a copy
        // TODO: if user wants to keep a copy
        // TODO: if user doesn't want to keep a copy
        usePlanningAppStore.getState().deleteGraph(currentlyFocusedGraph.id);
        // TODO: we also need to save data to database
    }
    useHotkeys(Key.Delete, handlePressDelete, { scopes: Scope.LeftSidebar });

    // TODO: after user focused graph, user can hit Enter key to select graph (isActive === true)
    // --------------------------------------------------------------------------------------------------
    const handleClicksOutsideComponent = useEffectEvent((e: MouseEvent) => {
        if (clickTargetRef.current === null) {
            return;
        }
        if (sidebarTriggerButtonRef.current === null) {
            return;
        }

        if (clickedOutsideDOMElements(e, clickTargetRef.current, sidebarTriggerButtonRef.current)) {
            handleSidebarOpen(false);
        }
    });
    useEffect(() => {
        const controller = new AbortController();
        const options = { signal: controller.signal };
        document.addEventListener("click", handleClicksOutsideComponent, options);

        return () => controller.abort();
    }, []);

    return (
        <>
            <Sidebar ref={clickTargetRef} collapsible="offcanvas" className="border-r">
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
                                                    buttonElement.toggleAttribute("data-active", graphOnMap.isFocused);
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
