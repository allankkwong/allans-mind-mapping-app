import { Button } from "@/components/ui/button.tsx";
import { Plus } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { v7 as uuidv7 } from "uuid";

import { usePlanningAppStore } from "./store/store.ts";
import type { PlanningAppState } from "./store/store.ts";
import type { WorkItemNode } from "@/types/workItemNode.ts";
import { CurrentStatus } from "@/types/currentStatus.ts";

function selector(state: PlanningAppState) {
    return {
        addNode: state.addNode,
    };
}

export function AddNodeButton() {
    const { addNode } = usePlanningAppStore(useShallow(selector));

    function handleAddNode() {
        const newNode: WorkItemNode = {
            id: uuidv7(),
            data: { label: "New work item", notes: "", currentStatus: CurrentStatus.UNRESOLVED },
            position: { x: 0, y: 0 },
        };
        addNode(newNode);
    }

    return (
        <Button variant="default" size="icon-lg" className="fixed right-10 bottom-10" onClick={handleAddNode}>
            <Plus />
        </Button>
    );
}
