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
import { UseMutateAsyncFunction } from "@tanstack/react-query";

import type { SaveDataVariables } from "@/types/saveDataVariables.ts";
import { usePlanningAppStore } from "./store/store.ts";

type AppQuitAlertDialogProps = {
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
    mutateAsync: UseMutateAsyncFunction<void, Error, SaveDataVariables, unknown>;
};

export function AppQuitAlertDialog({ isOpen, onOpenChange, mutateAsync }: AppQuitAlertDialogProps) {
    async function handleClickSaveBtn() {
        // send the current state to the main process for saving to the database
        try {
            await mutateAsync({
                nodes: usePlanningAppStore.getState().nodes,
                edges: usePlanningAppStore.getState().edges,
                settingsObj: usePlanningAppStore.getState().settings,
            });
            window.electronAPI.quitApp();
        } catch (e) {
            console.error(e);
        }
    }

    function handleDontSaveBtn() {
        window.electronAPI.quitApp();
    }
    return (
        <AlertDialog open={isOpen} onOpenChange={onOpenChange}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Save changes before closing?</AlertDialogTitle>
                    <AlertDialogDescription>Your changes will be lost if you don't save them.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogAction onClick={handleDontSaveBtn} variant="destructive">
                        Don't Save
                    </AlertDialogAction>
                    <AlertDialogCancel variant="outline">Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleClickSaveBtn}>Save</AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
