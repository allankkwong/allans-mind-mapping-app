import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import type { SavedGraphData } from "@/types/savedDataPayload.ts";
import { usePlanningAppStore } from "./store/store.ts";
import { useSaveDataContext } from "./saveDataContext.ts";
import { useHotkeys, useHotkeysContext } from "react-hotkeys-hook";
import { Scope } from "@/types/scope.ts";

type AppQuitAlertDialogProps = {
    isOpen: boolean;
    setAppQuitAlertDialogOpen: (open: boolean) => void;
};

export function AppQuitAlertDialog({ isOpen, setAppQuitAlertDialogOpen }: AppQuitAlertDialogProps) {
    const mutateAsync = useSaveDataContext();

    async function handleClickSaveBtn() {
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
                };
                graphDataObjs.push(graphDataObj);
            }
        }

        try {
            await mutateAsync({
                graphData: graphDataObjs,
                newSettingsObj: state.settings,
            });
            state.setAllUnsavedChangesStatusToFalse();
            window.electronAPI.quitApp();
        } catch (e) {
            console.error(e);
        }
    }

    // FIXME: keyboard shortcuts don't work!!!
    useHotkeys("s", handleClickSaveBtn, { scopes: Scope.AppQuitAlertDialog });

    useHotkeys("c", () => setAppQuitAlertDialogOpen(false), { scopes: Scope.AppQuitAlertDialog });

    function handleDontSaveBtn() {
        window.electronAPI.quitApp();
    }
    useHotkeys("d", handleDontSaveBtn, { scopes: Scope.AppQuitAlertDialog });

    // --------------------------------------------------------------------------------------------------
    const { disableScope, enableScope } = useHotkeysContext();
    function handleOpenChange(open: boolean) {
        setAppQuitAlertDialogOpen(open);
        if (open) {
            // FIXME: Not sure which to disable: LeftSidebar vs. Graph.
            disableScope(Scope.LeftSidebar);
            enableScope(Scope.AppQuitAlertDialog);
        } else {
            disableScope(Scope.AppQuitAlertDialog);
            enableScope(Scope.LeftSidebar);
        }
    }

    // FIXME: There is a space after underline span. WHY???
    return (
        <AlertDialog open={isOpen} onOpenChange={handleOpenChange}>
            <AlertDialogContent initialFocus={false}>
                <AlertDialogHeader>
                    <AlertDialogTitle>Save changes to ALL your graphs before closing?</AlertDialogTitle>
                    <AlertDialogDescription>
                        To save each graph separately, click "Cancel", switch to the graph you want to save and press
                        Ctrl + S.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogAction onClick={handleDontSaveBtn} variant="destructive">
                        <span className="underline">D</span>on't Save
                    </AlertDialogAction>
                    <AlertDialogCancel variant="outline">
                        <span className="underline">C</span>ancel
                    </AlertDialogCancel>
                    <AlertDialogAction onClick={handleClickSaveBtn}>
                        <span className="underline">S</span>ave all graphs
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
