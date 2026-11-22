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

import { usePlanningAppStore, type PlanningAppState } from "./store/store.ts";
import { Scope } from "@/types/scope.ts";

function selector(state: PlanningAppState) {
    return {
        isGraphDeleteAlertDialogOpen: state.isGraphDeleteAlertDialogOpen,
    };
}

type GraphDeleteAlertDialogProps = {
    graphId: string | null;
    handleDeleteGraph: (rightClickedGraphId: string | null) => void;
};

export function GraphDeleteAlertDialog({ graphId, handleDeleteGraph }: GraphDeleteAlertDialogProps) {
    const { isGraphDeleteAlertDialogOpen } = usePlanningAppStore(useShallow(selector));

    function handleOpenChange(open: boolean): void {
        usePlanningAppStore.setState({ isGraphDeleteAlertDialogOpen: open });
    }

    useHotkeys("d", () => handleDeleteGraph(graphId), { scopes: Scope.GraphDeleteAlertDialog });
    useHotkeys("c", () => handleOpenChange(false), { scopes: Scope.GraphDeleteAlertDialog });

    return (
        <AlertDialog open={isGraphDeleteAlertDialogOpen} onOpenChange={handleOpenChange}>
            <AlertDialogContent initialFocus={false}>
                <AlertDialogHeader>
                    <AlertDialogTitle>Are you sure you want to delete this graph?</AlertDialogTitle>
                    <AlertDialogDescription>Deleted graphs cannot be recovered.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogAction
                        onClick={() => handleDeleteGraph(graphId)}
                        variant="destructive"
                        className="gap-0"
                    >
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
