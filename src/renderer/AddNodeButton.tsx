import { Button } from "@/components/ui/button.tsx";
import { Plus } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { v7 as uuidv7 } from "uuid";

import { usePlanningAppStore } from "./store/store.ts";
import type { PlanningAppState } from "./store/store.ts";
import { createWorkItemNode, createNewDataObj, WorkItemNode, WorkItemNodeData } from "@/types/workItemNode.ts";
import { CurrentStatus } from "@/types/currentStatus.ts";

function selector(state: PlanningAppState) {
    return {
        addNode: state.addNode,
    };
}

export function AddNodeButton() {
    const { addNode } = usePlanningAppStore(useShallow(selector));

    function handleAddNode() {
        const newNode: WorkItemNode = createWorkItemNode(
            uuidv7(),
            createNewDataObj("New work item", "", CurrentStatus.UNRESOLVED),
            usePlanningAppStore.getState().settings.direction,
        );
        addNode(newNode);
    }

    return (
        <Button variant="default" size="icon-lg" className="fixed right-10 bottom-10" onClick={handleAddNode}>
            <Plus />
        </Button>
    );
}
