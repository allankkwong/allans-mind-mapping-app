import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { usePlanningAppStore } from "./store.ts";
import type { PlanningAppState, WorkItemNode } from "./store.ts";

const selector = (state: PlanningAppState) => ({
    nodes: state.nodes,
    setNodes: state.setNodes,
});

export function AddNodeIcon({ ref }) {
    const { nodes, setNodes } = usePlanningAppStore(useShallow(selector));

    function handleClick(): void {
        const pane = ref.current.getBoundingClientRect();

        const newNode: WorkItemNode = {
            id: "999", // TODO: update to something always unique
            data: { label: "testing", currentState: "unresolved" },
            // TODO: figure out how to set the correct position
            // position: { x: pane.height / 2, y: pane.width / 2 },
            position: { x: 0, y: 0 },
        };

        setNodes([...nodes, newNode]);
    }

    // const newNode = useCallback(() => {
    //     const pane = ref.current.getBoundingClientRect();

    //     const position = {
    //         x: pane.height / 2,
    //         y: pane.width / 2,
    //     };

    //     addNodes({
    //         ...node,
    //         selected: false,
    //         dragging: false,
    //         id: `${node.id}-copy`,
    //         position,
    //     });
    // }, [id, getNode, addNodes]);
    return (
        <Button variant="default" size="icon-lg" className="fixed right-10 bottom-10" onClick={handleClick}>
            <Plus />
        </Button>
    );
}
