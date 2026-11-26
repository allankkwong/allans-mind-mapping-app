import { useEffect } from "react";
import { useHotkeysContext } from "react-hotkeys-hook";
import { useShallow } from "zustand/react/shallow";

import { usePlanningAppStore, type PlanningAppState } from "@/renderer/store/planningAppStore.ts";
import { Scope } from "@/types/scope";
import { isNewConnectedNodeLabelInputOpen, isNewIsolatedNodeLabelInputOpen } from "./isNewNodeLabelInputOpen.ts";

function selector(state: PlanningAppState) {
    return {
        nodes: state.nodes,
        edges: state.edges,
        isAppQuitAlertDialogOpen: state.isAppQuitAlertDialogOpen,
        isGraphDeleteAlertDialogOpen: state.isGraphDeleteAlertDialogOpen,
        isLeftSidebarOpen: state.isLeftSidebarOpen,
        isEditingNewGraphTitle: state.isEditingNewGraphTitle,
        renamingExistingGraphId: state.renamingExistingGraphId,
        isSettingsDrawerOpen: state.isSettingsDrawerOpen,
        isSearching: state.isSearching,
    };
}

export function useAppScopeManager() {
    const { enableScope, disableScope } = useHotkeysContext();

    const {
        nodes,
        edges,
        isAppQuitAlertDialogOpen,
        isGraphDeleteAlertDialogOpen,
        isLeftSidebarOpen,
        isEditingNewGraphTitle,
        renamingExistingGraphId,
        isSettingsDrawerOpen,
        isSearching,
    } = usePlanningAppStore(useShallow(selector));

    function computeActiveScope(): Scope {
        if (isAppQuitAlertDialogOpen) {
            return Scope.AppQuitAlertDialog;
        }
        if (isGraphDeleteAlertDialogOpen) {
            return Scope.GraphDeleteAlertDialog;
        }
        if (isEditingNewGraphTitle) {
            return Scope.NewGraphNameInput;
        }
        if (renamingExistingGraphId !== null) {
            return Scope.GraphRenameInput;
        }
        if (isLeftSidebarOpen) {
            return Scope.LeftSidebar;
        }
        if (isSettingsDrawerOpen) {
            return Scope.SettingsDrawer;
        }
        if (isSearching) {
            return Scope.SearchBar;
        }
        if (isNewConnectedNodeLabelInputOpen(nodes, edges)) {
            return Scope.NewConnectedNodeLabelInput;
        }
        if (isNewIsolatedNodeLabelInputOpen(nodes)) {
            return Scope.NewConnectedNodeLabelInput;
        }

        return Scope.Graph;
    }

    const activeScope = computeActiveScope();

    useEffect(() => {
        // Ensure only the selected scope is active.
        for (const scope of Object.values(Scope)) {
            if (scope !== activeScope) {
                disableScope(scope);
            }
        }

        enableScope(activeScope);
    }, [activeScope, enableScope, disableScope]);
    // console.log("activeScope:", activeScope);
}
