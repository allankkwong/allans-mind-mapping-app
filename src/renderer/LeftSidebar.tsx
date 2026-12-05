import { useState, useRef, useEffect, useEffectEvent, RefObject } from "react";
import { GalleryVerticalEnd, Plus } from "lucide-react";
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
import { useHotkeys } from "react-hotkeys-hook";
import { useSidebar } from "@/components/ui/sidebar";
import { Kbd } from "@/components/ui/kbd";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

import { usePlanningAppStore, type PlanningAppState } from "./store/planningAppStore.ts";
import { NewGraphTitleInput } from "./NewGraphTitleInput.tsx";
import { GraphRenameInput } from "./GraphRenameInput.tsx";
import { GraphSidebarContextMenu } from "./GraphSidebarContextMenu.tsx";
import { Key } from "@/types/key.ts";
import { Scope } from "@/types/scope.ts";
import { clickedOutsideDOMElements } from "@/renderer/utils/clickedOutsideDOMElements.ts";
import { GraphDeleteAlertDialog } from "./GraphDeleteAlertDialog.tsx";
import { type GraphOnSidebar } from "./LeftSidebarProvider.tsx";
import { modifierKey } from "./utils/modifierKey.ts";

function selector(state: PlanningAppState) {
    return {
        activeGraphId: state.activeGraphId,
        graphs: state.graphs,
        isEditingNewGraphTitle: state.isEditingNewGraphTitle,
        renamingExistingGraphId: state.renamingExistingGraphId,
    };
}

type LeftSidebarProps = {
    sidebarTriggerButtonRef: RefObject<HTMLButtonElement | null>;
    handleSidebarOpen: (open: boolean) => void;
    indexRef: RefObject<number>;
    graphsOnSidebarMap: Map<string, GraphOnSidebar>;
    setGraphsOnSidebarMap: (value: React.SetStateAction<Map<string, GraphOnSidebar>>) => void;
    unsetFocus: () => void;
};

export function LeftSidebar({
    sidebarTriggerButtonRef,
    handleSidebarOpen,
    indexRef,
    graphsOnSidebarMap,
    setGraphsOnSidebarMap,
    unsetFocus,
}: LeftSidebarProps) {
    const sidebarRef = useRef<HTMLDivElement>(null);
    const sidebarMenuRef = useRef<HTMLUListElement>(null);

    const addGraphButtonRef = useRef<HTMLButtonElement>(null);

    const [isContextMenuOpen, setContextMenuOpen] = useState<boolean>(false);
    const [selectedGraphId, setSelectedGraphId] = useState<string | null>(null);
    const [event, setEvent] = useState<React.MouseEvent | null>(null);
    const isCreatedByMouseClickRef = useRef<boolean>(null);

    const { open } = useSidebar();

    const { activeGraphId, graphs, isEditingNewGraphTitle, renamingExistingGraphId } = usePlanningAppStore(
        useShallow(selector),
    );
    const nonDeletedGraphs = graphs.filter((graph) => !graph.isDeleted);

    function handleRightClickGraphMenuItem(e: React.MouseEvent, graphId: string): void {
        // Prevent native context menu from showing
        e.preventDefault();

        // open context menu for that item
        setContextMenuOpen(true);
        setSelectedGraphId(graphId);
        setEvent(e);

        // update isFocused for each graph
        const newMap = new Map<string, GraphOnSidebar>();
        for (let i = 0; i < nonDeletedGraphs.length; i++) {
            const graph = nonDeletedGraphs[i];

            if (graph.id === graphId) {
                newMap.set(graph.id, {
                    id: graph.id,
                    title: graph.title,
                    isFocused: true,
                });

                indexRef.current = i;
            } else {
                newMap.set(graph.id, {
                    id: graph.id,
                    title: graph.title,
                    isFocused: false,
                });
            }
        }

        setGraphsOnSidebarMap(newMap);
    }

    // --------------------------------------------------------------------------------------------------
    function handlePressCtrlN() {
        // if user pressed Ctrl + N while LeftSidebar is collapsed, open LeftSidebar to allow user create the graph title
        handleSidebarOpen(true);

        usePlanningAppStore.setState({ isEditingNewGraphTitle: true });
    }
    useHotkeys("mod+n", handlePressCtrlN);

    // --------------------------------------------------------------------------------------------------

    function handlePressArrowKeys(e: KeyboardEvent) {
        // move indexRef.current by +1 or -1
        if (e.key === Key.ArrowUp) {
            if (indexRef.current === 0) {
                return;
            }
            indexRef.current--;
        } else if (e.key === Key.ArrowDown) {
            if (indexRef.current === nonDeletedGraphs.length - 1) {
                return;
            }
            indexRef.current++;
        }

        // update isFocused for each graph
        const newMap = new Map<string, GraphOnSidebar>();
        for (const graph of nonDeletedGraphs) {
            if (graph.id === nonDeletedGraphs[indexRef.current].id) {
                newMap.set(graph.id, {
                    id: graph.id,
                    title: graph.title,
                    isFocused: true,
                });
            } else {
                newMap.set(graph.id, {
                    id: graph.id,
                    title: graph.title,
                    isFocused: false,
                });
            }
        }

        setGraphsOnSidebarMap(newMap);
    }
    useHotkeys([Key.ArrowUp, Key.ArrowDown].join(", "), handlePressArrowKeys, { scopes: Scope.LeftSidebar });

    // --------------------------------------------------------------------------------------------------
    function handleClickSidebarMenuButton(graphId: string): void {
        usePlanningAppStore.getState().switchGraph(graphId);

        // update isFocused for each graph
        const newMap = new Map<string, GraphOnSidebar>();
        for (let i = 0; i < nonDeletedGraphs.length; i++) {
            const graph = nonDeletedGraphs[i];

            if (graph.id === graphId) {
                newMap.set(graph.id, {
                    id: graph.id,
                    title: graph.title,
                    isFocused: true,
                });

                indexRef.current = i;
            } else {
                newMap.set(graph.id, {
                    id: graph.id,
                    title: graph.title,
                    isFocused: false,
                });
            }
        }

        setGraphsOnSidebarMap(newMap);
    }

    // --------------------------------------------------------------------------------------------------
    function handlePressF2() {
        if (indexRef.current === -1) {
            return;
        }

        const currentlyFocusedGraph = graphsOnSidebarMap.get(nonDeletedGraphs[indexRef.current].id);
        if (currentlyFocusedGraph === undefined) {
            throw new Error(
                "ERROR in LeftSidebar.tsx: currentlyFocusedGraph === undefined when handlePressF2() is called.",
            );
        }

        usePlanningAppStore.setState({ renamingExistingGraphId: currentlyFocusedGraph.id });
        isCreatedByMouseClickRef.current = false;
    }
    useHotkeys(Key.F2, handlePressF2, { scopes: Scope.LeftSidebar });

    // --------------------------------------------------------------------------------------------------
    function handleClickDeleteButton() {
        if (indexRef.current === -1) {
            return;
        }

        const currentlyFocusedGraph = graphsOnSidebarMap.get(nonDeletedGraphs[indexRef.current].id);
        if (currentlyFocusedGraph === undefined) {
            throw new Error(
                "ERROR in LeftSidebar.tsx: currentlyFocusedGraph === undefined when handleClickDeleteButton() is called.",
            );
        }

        usePlanningAppStore.setState({ isGraphDeleteAlertDialogOpen: true });
        setSelectedGraphId(currentlyFocusedGraph.id);
    }
    useHotkeys(Key.Delete, handleClickDeleteButton, { scopes: Scope.LeftSidebar });

    // --------------------------------------------------------------------------------------------------

    function handlePressEscKey() {
        unsetFocus();
    }
    useHotkeys(Key.Escape, handlePressEscKey, { scopes: Scope.LeftSidebar });

    function handleClicksOutsideSidebarMenu(e: React.MouseEvent) {
        // TODO: if focus is NOT on one of the SidebarMenuButtons, return
        if (sidebarMenuRef.current === null) {
            return;
        }
        if (!(e.target instanceof Node)) {
            throw new Error("ERROR in handleClicksOutsideSidebarMenu in LeftSidebar.tsx: e.target is not a Node");
        }
        if (!sidebarMenuRef.current.contains(e.target)) {
            unsetFocus();
        }
    }

    // --------------------------------------------------------------------------------------------------
    const handleClicksOutsideComponent = useEffectEvent((e: MouseEvent) => {
        if (!open) {
            return;
        }

        if (sidebarRef.current === null) {
            return;
        }
        if (sidebarTriggerButtonRef.current === null) {
            return;
        }

        if (clickedOutsideDOMElements(e, sidebarRef.current, sidebarTriggerButtonRef.current)) {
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
            <Sidebar
                ref={sidebarRef}
                onClick={handleClicksOutsideSidebarMenu}
                collapsible="offcanvas"
                className="border-r"
            >
                {/* Workspace header */}
                <SidebarHeader>
                    <SidebarMenu>
                        <SidebarMenuItem>
                            <SidebarMenuButton size="lg" className="h-12" tooltip="Acme Inc">
                                <div className="flex aspect-square size-10 items-center justify-center rounded-xl bg-blue-600 text-white">
                                    <GalleryVerticalEnd className="size-5" />
                                </div>

                                <div className="grid flex-1 text-left text-sm leading-tight">
                                    <span className="truncate font-semibold">Allan's Mind Mapping App</span>
                                </div>
                            </SidebarMenuButton>
                        </SidebarMenuItem>
                    </SidebarMenu>
                </SidebarHeader>

                {/* Main navigation */}
                <SidebarContent>
                    <SidebarGroup>
                        <SidebarGroupLabel>Mind Maps</SidebarGroupLabel>
                        <Tooltip>
                            <TooltipTrigger
                                render={
                                    <SidebarGroupAction
                                        ref={addGraphButtonRef}
                                        onClick={() => usePlanningAppStore.setState({ isEditingNewGraphTitle: true })}
                                    >
                                        <Plus /> <span className="sr-only">Add New Graph</span>
                                    </SidebarGroupAction>
                                }
                            />
                            <TooltipContent side="right">
                                Add New Graph <Kbd>{modifierKey} + N</Kbd>
                            </TooltipContent>
                        </Tooltip>

                        <SidebarMenu ref={sidebarMenuRef}>
                            {isEditingNewGraphTitle && <NewGraphTitleInput addGraphButtonRef={addGraphButtonRef} />}
                            {nonDeletedGraphs.map((graph) => {
                                return (
                                    <SidebarMenuItem key={graph.id}>
                                        {renamingExistingGraphId === graph.id ? (
                                            <GraphRenameInput
                                                renamingExistingGraphId={renamingExistingGraphId}
                                                isCreatedByMouseClickRef={isCreatedByMouseClickRef}
                                                setSelectedGraphId={setSelectedGraphId}
                                            />
                                        ) : (
                                            <SidebarMenuButton
                                                onClick={() => handleClickSidebarMenuButton(graph.id)}
                                                onContextMenu={(e: React.MouseEvent) =>
                                                    handleRightClickGraphMenuItem(e, graph.id)
                                                }
                                                type="button"
                                                isActive={graph.id === activeGraphId}
                                                // TODO: Update styling of focus-visible. Make it different from isActive
                                                className="focus-visible:bg-sidebar-accent focus-visible:font-medium focus-visible:text-sidebar-accent-foreground focus-visible:ring-0 focus-visible:outline-none"
                                                ref={(buttonElement: HTMLButtonElement | null) => {
                                                    if (!open) {
                                                        return;
                                                    }

                                                    if (isEditingNewGraphTitle) {
                                                        // if user is editing new graph title, don't set focus
                                                        // This allows the <input> field's autoFocus=true to take effect
                                                        return;
                                                    }

                                                    if (buttonElement === null) {
                                                        return;
                                                    }

                                                    const graphOnMap = graphsOnSidebarMap.get(graph.id);
                                                    if (graphOnMap === undefined) {
                                                        return;
                                                    }

                                                    if (graphOnMap.isFocused) {
                                                        buttonElement.focus();
                                                    }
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
                selectedGraphId={selectedGraphId}
                event={event}
                setContextMenuOpen={setContextMenuOpen}
                setEvent={setEvent}
                isCreatedByMouseClickRef={isCreatedByMouseClickRef}
                setSelectedGraphId={setSelectedGraphId}
            />
            <GraphDeleteAlertDialog
                selectedGraphId={selectedGraphId}
                setSelectedGraphId={setSelectedGraphId}
                indexRef={indexRef}
            />
        </>
    );
}
