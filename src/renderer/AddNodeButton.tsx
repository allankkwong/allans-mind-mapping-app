import { Button } from "@/components/ui/button.tsx";
import { Plus } from "lucide-react";

type AddNodeButtonProps = {
    handleAddIsolatedNode: () => void;
};

export function AddNodeButton({ handleAddIsolatedNode }: AddNodeButtonProps) {
    return (
        <Button variant="default" size="icon-lg" className="fixed right-10 bottom-10" onClick={handleAddIsolatedNode}>
            <Plus />
        </Button>
    );
}
