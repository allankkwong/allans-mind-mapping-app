import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useShallow } from "zustand/react/shallow";
import { usePlanningAppStore, type PlanningAppState } from "./store.ts";

import type { WorkItemNode } from "@/types/workItemNode.ts";

const selector = (state: PlanningAppState) => ({
    updateNodeLabel: state.updateNodeLabel,
});

type WorkItemDialogProps = {
    isDialogOpen: boolean;
    setDialogOpen: React.Dispatch<React.SetStateAction<boolean>>;
    doubleClickedNode: WorkItemNode | null;
    setDoubleClickedNode: React.Dispatch<React.SetStateAction<WorkItemNode | null>>;
};

export function WorkItemDialog({
    isDialogOpen,
    setDialogOpen,
    doubleClickedNode,
    setDoubleClickedNode,
}: WorkItemDialogProps) {
    const { updateNodeLabel } = usePlanningAppStore(useShallow(selector));
    // TODO: learn how to submit form in React, then implement
    return (
        <Dialog
            open={isDialogOpen}
            onOpenChange={(newOpen) => {
                setDialogOpen(newOpen);
                if (!newOpen) {
                    setDoubleClickedNode(null);
                }
            }}
        >
            <form>
                <DialogContent className="sm:max-w-sm">
                    <DialogHeader>
                        <DialogTitle>Edit Work Item</DialogTitle>
                    </DialogHeader>
                    <FieldGroup>
                        <Field>
                            <FieldLabel htmlFor="work-item">Work Item Description</FieldLabel>
                            <Input
                                id="work-item"
                                name="work-item"
                                defaultValue={doubleClickedNode?.data?.label ?? "My Work Item"}
                            />
                        </Field>
                        <Field>
                            <FieldLabel htmlFor="notes">Notes</FieldLabel>
                            <Textarea id="notes" placeholder="Enter your notes here." />
                        </Field>
                    </FieldGroup>
                    <DialogFooter>
                        <DialogClose render={<Button variant="outline">Cancel</Button>} />
                        {/* <Button type="submit" onClick={() => updateNodeLabel(doubleClickedNode?.id, )}> */}
                        <Button type="submit">Save changes</Button>
                    </DialogFooter>
                </DialogContent>
            </form>
        </Dialog>
    );
}
