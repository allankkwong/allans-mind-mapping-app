import { Button } from "@/components/ui/button.tsx";
import { Plus } from "lucide-react";
import { RefObject } from "react";

type AddNodeButtonProps = {
    handleAddIsolatedNode: () => void;
    addNodeButtonRef: RefObject<HTMLButtonElement | null>;
};

export function AddNodeButton({ handleAddIsolatedNode, addNodeButtonRef }: AddNodeButtonProps) {
    return (
        <Button
            ref={addNodeButtonRef}
            variant="default"
            size="icon-lg"
            className="fixed right-10 bottom-10"
            onClick={handleAddIsolatedNode}
        >
            <Plus />
        </Button>
    );
}
