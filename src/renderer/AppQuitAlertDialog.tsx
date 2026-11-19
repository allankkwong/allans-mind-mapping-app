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

type AppQuitAlertDialogProps = {
    isOpen: boolean;
    setAppQuitAlertDialogOpen: (open: boolean) => void;
};

export function AppQuitAlertDialog({ isOpen, setAppQuitAlertDialogOpen }: AppQuitAlertDialogProps) {
    const mutateAsync = useSaveDataContext();

    async function handleClickSaveBtn() {
        // user saves changes of ALL graphs opened in app
        // send the current state to the main process for saving to the database
        try {
            const graphDataObjs: SavedGraphData[] = [];
            const state = usePlanningAppStore.getState();

            for (const graph of state.graphs) {
                const graphContent = state.graphCache.get(graph.id);
                if (graphContent === undefined) {
                    throw new Error(`ERROR: graphId ${graph.id} NOT FOUND in state.graphCache`);
                }

                const graphDataObj: SavedGraphData = {
                    graphId: graph.id,
                    newGraphTitle: graph.title,
                    newNodes: graphContent.nodes,
                    newEdges: graphContent.edges,
                };
                graphDataObjs.push(graphDataObj);
            }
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

    function handleDontSaveBtn() {
        window.electronAPI.quitApp();
    }
    return (
        <AlertDialog open={isOpen} onOpenChange={setAppQuitAlertDialogOpen}>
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
                        Don't Save
                    </AlertDialogAction>
                    <AlertDialogCancel variant="outline">Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleClickSaveBtn}>Save all graphs</AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
