import { useRef, useState } from "react";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { useShallow } from "zustand/react/shallow";

import { LeftSidebar } from "./LeftSidebar";
import { usePlanningAppStore, type PlanningAppState } from "@/renderer/store/store.ts";

function selector(state: PlanningAppState) {
    return {
        isLeftSidebarOpen: state.isLeftSidebarOpen,
        graphs: state.graphs,
    };
}

export type GraphOnSidebar = {
    id: string;
    title: string;
    isFocused: boolean;
};

export function LeftSidebarProvider() {
    const sidebarTriggerButtonRef = useRef<HTMLButtonElement>(null);
    const { isLeftSidebarOpen, graphs } = usePlanningAppStore(useShallow(selector));

    const indexRef = useRef<number>(-1);

    const nonDeletedGraphs = graphs.filter((graph) => !graph.isDeleted);

    const initMap = new Map<string, GraphOnSidebar>();
    for (const graph of nonDeletedGraphs) {
        initMap.set(graph.id, {
            id: graph.id,
            title: graph.title,
            isFocused: false,
        });
    }
    const [graphsOnSidebarMap, setGraphsOnSidebarMap] = useState<Map<string, GraphOnSidebar>>(initMap);

    function unsetFocus() {
        console.log("unsetFocus called");

        // reset indexRef
        indexRef.current = -1;

        // move focus to document.body
        document.body.focus();

        // set isFocused to false for all graphs, then trigger re-render
        const newMap = new Map<string, GraphOnSidebar>();
        for (const graph of nonDeletedGraphs) {
            newMap.set(graph.id, {
                id: graph.id,
                title: graph.title,
                isFocused: false,
            });
        }
        setGraphsOnSidebarMap(newMap);
    }

    function handleSidebarOpen(open: boolean): void {
        usePlanningAppStore.setState({ isLeftSidebarOpen: open });
        if (!open) {
            unsetFocus();
        }
    }

    return (
        <div className="dark">
            <SidebarProvider
                open={isLeftSidebarOpen}
                onOpenChange={handleSidebarOpen}
                defaultOpen={false}
                style={
                    {
                        "--sidebar-width": "20rem",
                        "--sidebar-width-mobile": "20rem",
                    } as React.CSSProperties
                }
            >
                <LeftSidebar
                    sidebarTriggerButtonRef={sidebarTriggerButtonRef}
                    handleSidebarOpen={handleSidebarOpen}
                    indexRef={indexRef}
                    graphsOnSidebarMap={graphsOnSidebarMap}
                    setGraphsOnSidebarMap={setGraphsOnSidebarMap}
                    nonDeletedGraphs={nonDeletedGraphs}
                    unsetFocus={unsetFocus}
                />
                <SidebarTrigger ref={sidebarTriggerButtonRef} className="text-white" />
            </SidebarProvider>
        </div>
    );
}
