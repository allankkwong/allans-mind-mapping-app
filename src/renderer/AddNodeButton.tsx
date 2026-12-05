import { RefObject } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import { Kbd } from "@/components/ui/kbd";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { modifierKey } from "./utils/modifierKey";

type AddNodeButtonProps = {
    handleAddIsolatedNode: () => void;
    addNodeButtonRef: RefObject<HTMLButtonElement | null>;
};

export function AddNodeButton({ handleAddIsolatedNode, addNodeButtonRef }: AddNodeButtonProps) {
    return (
        <Tooltip>
            <TooltipTrigger
                render={
                    <Button
                        ref={addNodeButtonRef}
                        variant="default"
                        size="icon-lg"
                        className="fixed right-5 bottom-7"
                        onClick={handleAddIsolatedNode}
                    >
                        <Plus />
                    </Button>
                }
            />
            <TooltipContent side="top">
                Add New Isolated Node <Kbd>{modifierKey} + I</Kbd>
            </TooltipContent>
        </Tooltip>
    );
}
