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
import { useHotkeys } from "react-hotkeys-hook";

import { usePlanningAppStore, type PlanningAppState } from "./store/planningAppStore.ts";
import { Scope } from "@/types/scope.ts";
import { RefObject } from "react";

function selector(state: PlanningAppState) {
    return {
        isGraphDeleteAlertDialogOpen: state.isGraphDeleteAlertDialogOpen,
    };
}

type GraphDeleteAlertDialogProps = {
    selectedGraphId: string | null;
    setSelectedGraphId: (value: React.SetStateAction<string | null>) => void;
    indexRef: RefObject<number>;
};

export function GraphDeleteAlertDialog({ selectedGraphId, setSelectedGraphId, indexRef }: GraphDeleteAlertDialogProps) {
    const { isGraphDeleteAlertDialogOpen } = usePlanningAppStore(useShallow(selector));

    function handleDeleteGraph(): void {
        if (selectedGraphId === null) {
            return;
        }

        usePlanningAppStore.getState().deleteGraph(selectedGraphId);
        handleOpenChange(false);
    }

    function handleOpenChange(open: boolean): void {
        usePlanningAppStore.setState({ isGraphDeleteAlertDialogOpen: open });
        if (!open) {
            setSelectedGraphId(null);
            indexRef.current = -1;
        }
    }

    useHotkeys("d", handleDeleteGraph, { scopes: Scope.GraphDeleteAlertDialog });
    useHotkeys("c", () => handleOpenChange(false), { scopes: Scope.GraphDeleteAlertDialog });

    return (
        <AlertDialog open={isGraphDeleteAlertDialogOpen} onOpenChange={handleOpenChange}>
            <AlertDialogContent initialFocus={false}>
                <AlertDialogHeader>
                    <AlertDialogTitle>Are you sure you want to delete this graph?</AlertDialogTitle>
                    <AlertDialogDescription>Deleted graphs cannot be recovered.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogAction onClick={handleDeleteGraph} variant="destructive" className="gap-0">
                        <span className="underline">D</span>elete
                    </AlertDialogAction>
                    <AlertDialogCancel variant="outline" className="gap-0">
                        <span className="underline">C</span>ancel
                    </AlertDialogCancel>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
