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
import { useShallow } from "zustand/react/shallow";

import { usePlanningAppStore, type PlanningAppState } from "./store/planningAppStore.ts";
import { useHotkeys } from "react-hotkeys-hook";
import { Scope } from "@/types/scope.ts";

function selector(state: PlanningAppState) {
    return {
        isAppQuitAlertDialogOpen: state.isAppQuitAlertDialogOpen,
    };
}

type AppQuitAlertDialogProps = {
    handleGlobalSave: (isQuittingApp: boolean) => Promise<void>;
};

export function AppQuitAlertDialog({ handleGlobalSave }: AppQuitAlertDialogProps) {
    const { isAppQuitAlertDialogOpen } = usePlanningAppStore(useShallow(selector));

    useHotkeys("s", () => handleGlobalSave(true), { scopes: Scope.AppQuitAlertDialog });

    useHotkeys("c", () => handleOpenChange(false), { scopes: Scope.AppQuitAlertDialog });

    function handleDontSaveBtn() {
        window.electronAPI.quitApp();
    }
    useHotkeys("d", handleDontSaveBtn, { scopes: Scope.AppQuitAlertDialog });

    // --------------------------------------------------------------------------------------------------
    function handleOpenChange(open: boolean) {
        usePlanningAppStore.setState({
            isAppQuitAlertDialogOpen: open,
        });
    }

    return (
        <AlertDialog open={isAppQuitAlertDialogOpen} onOpenChange={handleOpenChange}>
            <AlertDialogContent initialFocus={false}>
                <AlertDialogHeader>
                    <AlertDialogTitle>Save changes to ALL your graphs before closing?</AlertDialogTitle>
                    <AlertDialogDescription>
                        To save each graph separately, click "Cancel", switch to the graph you want to save and press
                        Ctrl + S.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogAction onClick={handleDontSaveBtn} variant="destructive" className="gap-0">
                        <span className="underline">D</span>on't Save
                    </AlertDialogAction>
                    <AlertDialogCancel variant="outline" className="gap-0">
                        <span className="underline">C</span>ancel
                    </AlertDialogCancel>
                    <AlertDialogAction onClick={() => handleGlobalSave(true)} className="gap-0">
                        <span className="underline">S</span>ave all graphs
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
