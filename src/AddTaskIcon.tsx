import { useCallback, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { useReactFlow } from "@xyflow/react";

export function AddTaskIcon() {
    // TODO: add event handler to add new task

    // const ref: React.Ref<HTMLDivElement | null> = useRef<HTMLDivElement | null>(null);

    // function handleClick(event: React.MouseEvent) {}

    // const { getNode, setNodes, addNodes, setEdges } = useReactFlow();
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
        <Button variant="default" size="icon-lg" className="fixed right-10 bottom-10">
            <Plus />
        </Button>
    );
}
