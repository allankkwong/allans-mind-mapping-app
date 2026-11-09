import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { useShallow } from "zustand/react/shallow";
import { cn } from "cn";

import { LeftSidebarProvider } from "./LeftSidebarProvider.tsx";
import { usePlanningAppStore, type PlanningAppState } from "./store/store.ts";
import type { WorkItemNode } from "@/types/workItemNode.ts";
import { configureGraphElements, setNodesBackgroundColor } from "@/renderer/utils/configureGraphElements.ts";
import { getActiveGraphFromStore } from "@/renderer/store/getActiveGraphFromStore.ts";
import type { AppLevelData } from "@/types/appLevelData.ts";
import { FlowContainer } from "./FlowContainer.tsx";

async function fetchAppLevelData(): Promise<AppLevelData> {
    // TODO: add error handling
    return await window.electronAPI.getAppLevelData();
}
function selector(state: PlanningAppState) {
    return {
        activeGraphId: state.activeGraphId,
        graphs: state.graphs,
    };
}

// TODO: when user exits app, check whether ALL graphs have unsaved changes
export let unSavedChangesExists = {
    status: false,
};
export function AppContainer() {
    const { activeGraphId, graphs } = usePlanningAppStore(useShallow(selector));

    const { isPending, isError, data, error } = useQuery({
        queryFn: fetchAppLevelData,
        queryKey: ["graphTitles"],
    });
    useEffect(() => {
        if (!data) {
            return;
        }

        usePlanningAppStore.setState(data);
    }, [data]);

    // --------------------------------------------------------------------------------------------------
    useEffect(() => {
        function handleUserQuitApp() {
            if (!unSavedChangesExists.status) {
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
        <div className="flex">
            <div className="flex-none">
                <LeftSidebarProvider graphs={graphs} />
            </div>
            <div className={cn("flex-1", activeGraphId === null && "flex items-center justify-center")}>
                {activeGraphId === null ? (
                    <p>Select which graph to open on the left sidebar.</p>
                ) : (
                    <FlowContainer graphId={activeGraphId} />
                )}
            </div>
        </div>
    );
}
