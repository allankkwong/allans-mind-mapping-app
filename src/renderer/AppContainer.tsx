import { useEffect, useEffectEvent, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useShallow } from "zustand/react/shallow";
import { cn } from "cn";

import { LeftSidebarProvider } from "./LeftSidebarProvider.tsx";
import { usePlanningAppStore, type PlanningAppState } from "./store/store.ts";
import type { AppLevelData } from "@/types/appLevelData.ts";
import { FlowContainer } from "./FlowContainer.tsx";
import type { SavedDataPayload } from "@/types/savedDataPayload.ts";
import { AppQuitAlertDialog } from "./AppQuitAlertDialog.tsx";
import { SaveDataContext } from "./saveDataContext.ts";
import { GraphMetadata } from "@/types/schema.ts";
import { TopRightNavBar } from "./TopRightNavBar.tsx";
import { SettingsDrawerContext } from "./settingsDrawerContext.ts";

async function fetchAppLevelData(): Promise<AppLevelData> {
    // TODO: add error handling
    return await window.electronAPI.getAppLevelData();
}

function selector(state: PlanningAppState) {
    return {
        activeGraphId: state.activeGraphId,
    };
}

export function AppContainer() {
    // State for controlling the Alert Dialog's open or close state
    const [isAppQuitAlertDialogOpen, setAppQuitAlertDialogOpen] = useState<boolean>(false);

    const [isSearching, setSearching] = useState<boolean>(false);

    const { activeGraphId } = usePlanningAppStore(useShallow(selector));

    const { isPending, isError, data, error } = useQuery({
        queryFn: fetchAppLevelData,
        queryKey: ["graphTitles"],
    });
    useEffect(() => {
        if (!data) {
            return;
        }

        usePlanningAppStore.setState({
            hasUnsavedAppLevelChanges: false,
            activeGraphId: null,
            graphs: data.graphs.map((graph) => {
                const newGraph: Partial<GraphMetadata> = graph;
                newGraph.hasUnsavedChanges = false;
                return newGraph as GraphMetadata;
            }),
        });
    }, [data]);

    // --------------------------------------------------------------------------------------------------
    // Save current nodes and edges state to database
    async function saveToDatabase(variables: SavedDataPayload): Promise<void> {
        const response: boolean = await window.electronAPI.saveData(variables);

        if (!response) {
            throw new Error("Failed to save data.");
        }
        usePlanningAppStore.getState().setAllUnsavedChangesStatusToFalse();
    }

    const { mutateAsync } = useMutation({
        mutationFn: saveToDatabase,
    });

    // --------------------------------------------------------------------------------------------------
    useEffect(() => {
        function handleUserQuitApp(): void {
            if (!usePlanningAppStore.getState().isUnsavedChangesExists()) {
                // if there are no unsaved changes, just quit app without displaying the alert dialog
                window.electronAPI.quitApp();
                return;
            }
            setAppQuitAlertDialogOpen(true);
        }
        const cleanupFunction: () => void = window.electronAPI.onBeforeQuit(handleUserQuitApp);

        return cleanupFunction;
    }, []);

    const handleGlobalSearch = useEffectEvent((e: KeyboardEvent) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f") {
            /**
             * TODO: implement GLOBAL search nodes functionality
             *
             * TODO: (might need to refine this below, depending on capablities of sql search)
             * 1. user presses Ctrl + F
             *      - gets into searching mode:
             *          - display matching nodes in a menu
             *          - highlight matching nodes on screen (grey out other nodes)
             * 2. user press up/down arrow to select
             * 3. When user focuses on a node: highlight that node in more "catching" colour
             * 4. User hits enter:
             *      - that node gets "selected" state. All other nodes lose selected state
             *      - Quit searching mode:
             *          - remove menu which displays matching nodes on screen
             *          - stop highlight matching nodes on screen (grey out other nodes)
             */
            setSearching(true);
        }
    });

    useEffect(() => {
        const controller = new AbortController();
        const options = { signal: controller.signal };
        window.addEventListener("keydown", handleGlobalSearch, options);

        return () => controller.abort();
    }, []);

    if (isPending) {
        return <span>Loading graph titles...</span>;
    }

    if (isError) {
        return <span>Error: {error.message}</span>;
    }

    return (
        <SaveDataContext.Provider value={mutateAsync}>
            <div className="flex">
                <div className="flex-none">
                    <LeftSidebarProvider />
                </div>
                <div className={cn("flex-1", activeGraphId === null && "flex items-center justify-center")}>
                    {activeGraphId === null ? (
                        <p>Select which graph to open on the left sidebar.</p>
                    ) : (
                        <FlowContainer graphId={activeGraphId} />
                    )}
                </div>
            </div>
            <TopRightNavBar isSearching={isSearching} setSearching={setSearching} />
            <AppQuitAlertDialog isOpen={isAppQuitAlertDialogOpen} onOpenChange={setAppQuitAlertDialogOpen} />
        </SaveDataContext.Provider>
    );
}
