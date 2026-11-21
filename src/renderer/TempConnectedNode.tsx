import { Handle, Position, NodeProps } from "@xyflow/react";
import { useShallow } from "zustand/react/shallow";

import { usePlanningAppStore, type PlanningAppState } from "./store/store.ts";
import { NewConnectedNodeLabelInput } from "./NewConnectedNodeLabelInput.tsx";
import { Direction } from "@/types/direction.ts";

function selector(state: PlanningAppState) {
    return {
        settings: state.settings,
    };
}
// TODO: split into two components for isolated nodes vs. not isolated
// TODO: Create enum for different types of nodes for React Flow
export function TempConnectedNode({ id }: NodeProps) {
    const { settings } = usePlanningAppStore(useShallow(selector));

    return (
        <div className="react-flow__node react-flow__node-default" id={id}>
            <Handle type="target" position={settings.direction === Direction.TB ? Position.Top : Position.Left} />

            <NewConnectedNodeLabelInput />
            <Handle type="source" position={settings.direction === Direction.TB ? Position.Bottom : Position.Right} />
        </div>
    );
}
