import { useEffect, useState } from "react";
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

async function fetchAppLevelData(): Promise<AppLevelData> {
    // TODO: add error handling
    return await window.electronAPI.getAppLevelData();
}

function selector(state: PlanningAppState) {
    return {
        activeGraphId: state.activeGraphId,
    };
}

// FIXME: when user exits app, check whether ALL graphs have unsaved changes
// FIXME: since each save only saves 1 graph, we need to find a way to keep track of the save status of all graphs + settings

export function AppContainer() {
    // State for controlling the Alert Dialog's open or close state
    const [isAppQuitAlertDialogOpen, setAppQuitAlertDialogOpen] = useState<boolean>(false);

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
            // FIXME: dialog shows up even when there are no unsaved changes
            if (usePlanningAppStore.getState().getAllUnsavedChangesStatus()) {
                // if there are no unsaved changes, just quit app without displaying the alert dialog
                window.electronAPI.quitApp();
                return;
            }
            setAppQuitAlertDialogOpen(true);
        }
        const cleanupFunction: () => void = window.electronAPI.onBeforeQuit(handleUserQuitApp);

        return cleanupFunction;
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
            <AppQuitAlertDialog isOpen={isAppQuitAlertDialogOpen} onOpenChange={setAppQuitAlertDialogOpen} />
        </SaveDataContext.Provider>
    );
}
