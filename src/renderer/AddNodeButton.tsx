import { Button } from "@/components/ui/button.tsx";
import { Plus } from "lucide-react";
import { v7 as uuidv7 } from "uuid";

import { usePlanningAppStore } from "./store/store.ts";
import { createWorkItemNode, createNewDataObj, WorkItemNode } from "@/types/workItemNode.ts";
import { CurrentStatus } from "@/types/currentStatus.ts";

export function AddNodeButton() {
    // TODO: create temp node first
    function handleAddNode() {
        const newNode: WorkItemNode = createWorkItemNode(
            uuidv7(),
            createNewDataObj("New work item", "", CurrentStatus.UNRESOLVED),
        );
        usePlanningAppStore.getState().addNode(newNode);
    }

    return (
        <Button variant="default" size="icon-lg" className="fixed right-10 bottom-10" onClick={handleAddNode}>
            <Plus />
        </Button>
    );
}
