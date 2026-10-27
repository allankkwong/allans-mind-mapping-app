import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { useShallow } from "zustand/react/shallow";

import { usePlanningAppStore } from "./store.ts";
import type { WorkItemNode } from "./types/workItemNode.ts";

import type { PlanningAppState } from "./store.ts";
import { CurrentState } from "@/types/currentState.ts";

const selector = (state: PlanningAppState) => ({
    nodes: state.nodes,
    edges: state.edges,
    updateLayout: state.updateLayout,
});

export function AddNodeIcon() {
    const { nodes, edges, updateLayout } = usePlanningAppStore(useShallow(selector));

    function handleClick(): void {
        const newNode: WorkItemNode = {
            id: "999", // TODO: update to something always unique
            data: { label: "New work item", notes: "", currentState: CurrentState.UNRESOLVED },
            position: { x: 0, y: 0 },
        };

        updateLayout([...nodes, newNode], edges);
    }

    return (
        <Button variant="default" size="icon-lg" className="fixed right-10 bottom-10" onClick={handleClick}>
            <Plus />
        </Button>
    );
}
