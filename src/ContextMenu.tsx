import { useCallback } from "react";
import { useShallow } from "zustand/react/shallow";
import { useReactFlow } from "@xyflow/react";
import { type Edge } from "@xyflow/react";
import { usePlanningAppStore } from "./store.ts";
import type { PlanningAppState, WorkItemNode } from "./store.ts";

const selector = (state: PlanningAppState) => ({
    nodes: state.nodes,
    setNodes: state.setNodes,
    edges: state.edges,
    setEdges: state.setEdges,
    updateLayout: state.updateLayout,
});

type ContextMenuProps = {
    id: string;
    top: number;
    left: number;
    right: number;
    bottom: number;
};

export function ContextMenu({ id, top, left, right, bottom, ...props }: ContextMenuProps) {
    const { getNode } = useReactFlow();
    const { nodes, setNodes, edges, setEdges, updateLayout } = usePlanningAppStore(useShallow(selector));

    const duplicateNode = useCallback(() => {
        const originalNode = getNode(id);

        const newNode: WorkItemNode = {
            id: "1000", // TODO: update to something always unique
            data: { label: originalNode.data.label, currentState: "unresolved" },
            position: { x: 0, y: 0 },
        };

        updateLayout([...nodes, newNode], edges);
    }, [id, getNode]);

    const deleteNode = useCallback(() => {
        const remainingNodes: WorkItemNode[] = nodes.filter((node) => node.id !== id);
        const remainingEdges: Edge[] = edges.filter((edge) => edge.source !== id);

        updateLayout(remainingNodes, remainingEdges);
    }, [id, setNodes, setEdges]);

    return (
        <div style={{ top, left, right, bottom }} className="context-menu" {...props}>
            <button onClick={duplicateNode}>duplicate</button>
            <button onClick={deleteNode}>delete</button>
        </div>
    );
}
