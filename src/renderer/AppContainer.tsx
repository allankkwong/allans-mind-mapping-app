import { useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useShallow } from "zustand/react/shallow";
import { toast } from "@/components/ui/toast";

import { usePlanningAppStore, type PlanningAppState } from "./store/store.ts";
import { type AppLevelData } from "@/types/appLevelData.ts";
import { FlowContainer } from "./FlowContainer.tsx";
import { type SavedDataPayload, type SavedGraphData } from "@/types/savedDataPayload.ts";
import { AppQuitAlertDialog } from "./AppQuitAlertDialog.tsx";
import { SaveDataContext } from "./saveDataContext.ts";
import { GraphMetadata } from "@/types/schema.ts";
import { TopRightNavBar } from "./TopRightNavBar.tsx";
import { useHotkeys } from "react-hotkeys-hook";
import { Scope } from "@/types/scope.ts";
import { TopLeftNavBar } from "./TopLeftNavBar.tsx";
import { useAppScopeManager } from "./utils/useAppScopeManager.ts";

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
            settings: data.settings,
            graphs: data.graphs.map((graph) => {
                const newGraph: Partial<GraphMetadata> = graph;
                newGraph.hasUnsavedChanges = false;
                newGraph.isDeleted = false;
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
            usePlanningAppStore.setState({ isAppQuitAlertDialogOpen: true });
        }
        const cleanupFunction: () => void = window.electronAPI.onBeforeQuit(handleUserQuitApp);

        return cleanupFunction;
    }, []);

    // --------------------------------------------------------------------------------------------------
    function handleGlobalSearch() {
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
        usePlanningAppStore.setState({
            isSearching: true,
            isCtrlK: true,
        });
    }
    useHotkeys("ctrl+k", handleGlobalSearch, { scopes: Scope.Graph });

    // --------------------------------------------------------------------------------------------------
    /**
     * Saves changes to ALL graphs opened in app, as well as app level changes such as settings
     * @param isQuittingApp true if handleGlobalSave() is triggered by user attempting to quit app
     */
    async function handleGlobalSave(isQuittingApp: boolean) {
        // user saves changes of ALL graphs opened in app
        // send the current state to the main process for saving to the database
        const graphDataObjs: SavedGraphData[] = [];
        const state = usePlanningAppStore.getState();

        // handle graphs in graphCache
        for (const graph of state.graphs) {
            if (graph.id === state.activeGraphId) {
                // for the active graph, we draw data directly from state.nodes and state.edges,
                // because data in graphCache is out of date
                const graphDataObj: SavedGraphData = {
                    graphId: graph.id,
                    newGraphTitle: graph.title,
                    newNodes: state.nodes,
                    newEdges: state.edges,
                    isDeleted: false, // the active graph cannot be deleted
                };
                graphDataObjs.push(graphDataObj);
            } else {
                // for non-active graphs, we can safely draw data from graphCache
                const graphContent = state.graphCache.get(graph.id);
                if (graphContent === undefined) {
                    // The graph's would not be in graphCache if user didn't open this graph since he opened the app, thus never drawn data of that graph from database
                    continue;
                }

                const graphDataObj: SavedGraphData = {
                    graphId: graph.id,
                    newGraphTitle: graph.title,
                    newNodes: graphContent.nodes,
                    newEdges: graphContent.edges,
                    isDeleted: graph.isDeleted,
                };
                graphDataObjs.push(graphDataObj);
            }
        }

        try {
            // send app data to main process
            await mutateAsync({
                savedGraphData: graphDataObjs,
                newSettingsObj: state.settings,
            });

            // after successfully saving data
            state.setAllUnsavedChangesStatusToFalse();

            if (isQuittingApp) {
                window.electronAPI.quitApp();
            } else {
                toast.add({
                    description: "All changes to all graphs are successfully saved.",
                });
            }
        } catch (e) {
            console.error(e);
            const description = e instanceof Error ? `${e.name}: ${e.message}` : String(e);
            toast.add({
                type: "error",
                description: description,
                priority: "high",
            });
        }
    }
    useHotkeys("ctrl+shift+s", () => handleGlobalSave(false), {
        preventDefault: true, // Prevent the browser's default "Save Page" dialog from opening
    });

    // --------------------------------------------------------------------------------------------------
    useAppScopeManager();

    // --------------------------------------------------------------------------------------------------
    if (isPending) {
        return <span className="flex items-center justify-center">Loading graph titles...</span>;
    }

    if (isError) {
        return <span>Error: {error.message}</span>;
    }

    function getStyles() {
        if (activeGraphId === null) {
            return {
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                height: "100dvh",
            };
        } else {
            return {};
        }
    }

    return (
        <SaveDataContext.Provider value={mutateAsync}>
            <TopLeftNavBar />
            <div style={getStyles()}>
                {activeGraphId === null ? (
                    <p>Select which graph to open on the left sidebar.</p>
                ) : (
                    <FlowContainer graphId={activeGraphId} />
                )}
            </div>
            <TopRightNavBar />
            <AppQuitAlertDialog handleGlobalSave={handleGlobalSave} />
        </SaveDataContext.Provider>
    );
}
