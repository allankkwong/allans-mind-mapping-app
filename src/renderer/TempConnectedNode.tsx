import { Handle, Position } from "@xyflow/react";
import { useShallow } from "zustand/react/shallow";

import { usePlanningAppStore, type PlanningAppState } from "./store/planningAppStore.ts";
import { NewConnectedNodeLabelInput } from "./NewConnectedNodeLabelInput.tsx";
import { Direction } from "@/types/direction.ts";

function selector(state: PlanningAppState) {
    return {
        settings: state.settings,
    };
}

export function TempConnectedNode() {
    const { settings } = usePlanningAppStore(useShallow(selector));

    return (
        <div className="react-flow__node react-flow__node-default" data-customnode>
            <Handle type="target" position={settings.direction === Direction.TB ? Position.Top : Position.Left} />

            <NewConnectedNodeLabelInput />
            <Handle type="source" position={settings.direction === Direction.TB ? Position.Bottom : Position.Right} />
        </div>
    );
}
