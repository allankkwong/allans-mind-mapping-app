import { Button } from "@/components/ui/button.tsx";
import { Plus } from "lucide-react";
import { useShallow } from "zustand/react/shallow";

import { usePlanningAppStore } from "./store.ts";
import type { PlanningAppState } from "./store.ts";

function selector(state: PlanningAppState) {
    return {
        addNode: state.addNode,
    };
}

export function AddNodeIcon() {
    const { addNode } = usePlanningAppStore(useShallow(selector));

    return (
        <Button variant="default" size="icon-lg" className="fixed right-10 bottom-10" onClick={addNode}>
            <Plus />
        </Button>
    );
}
