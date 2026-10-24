import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { Node } from "@xyflow/react";

type TaskNodeData = {
    label: string;
    currentState?: string;
};

type TaskDialogProps = {
    isDialogOpen: boolean;
    setDialogOpen: React.Dispatch<React.SetStateAction<boolean>>;
    doubleClickedNode: Node<TaskNodeData> | null;
    setDoubleClickedNode: React.Dispatch<React.SetStateAction<Node<TaskNodeData> | null>>;
};

export function WorkItemDialog({
    isDialogOpen,
    setDialogOpen,
    doubleClickedNode,
    setDoubleClickedNode,
}: TaskDialogProps) {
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
                        <Button type="submit">Save changes</Button>
                    </DialogFooter>
                </DialogContent>
            </form>
        </Dialog>
    );
}
