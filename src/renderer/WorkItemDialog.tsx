import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useShallow } from "zustand/react/shallow";
import { z } from "zod";
import { useForm } from "@tanstack/react-form";

import { usePlanningAppStore, type PlanningAppState } from "./store.ts";
import { CurrentStatus } from "@/types/currentStatus.ts";

import type { WorkItemNode } from "@/types/workItemNode.ts";

const workItemStatuses = [
    { label: CurrentStatus.UNRESOLVED, value: CurrentStatus.UNRESOLVED },
    { label: CurrentStatus.RESOLVED, value: CurrentStatus.RESOLVED },
    { label: CurrentStatus.LATER, value: CurrentStatus.LATER },
];

// const selector = (state: PlanningAppState) => ({
//     updateNodeContent: state.updateNodeContent,
// });

type WorkItemDialogProps = {
    isDialogOpen: boolean;
    doubleClickedNode: WorkItemNode | null;
    onOpenChange: (newIsOpen: boolean) => void;
};

export function WorkItemDialog({ isDialogOpen, doubleClickedNode, onOpenChange }: WorkItemDialogProps) {
    // const { updateNodeContent } = usePlanningAppStore(useShallow(selector));
    const form = useForm({
        onSubmit: ({ value }) => {
            const dataObj = doubleClickedNode?.data;
            updateNodeContent(doubleClickedNode.id, dataObj?.label, dataObj.notes);
        },
    });

    // TODO: learn how to submit form in React, then implement
    return (
        <Dialog open={isDialogOpen} onOpenChange={onOpenChange}>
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
                        <Field>
                            <FieldLabel htmlFor="current-status">Current work item status</FieldLabel>
                            <Select items={workItemStatuses}>
                                <SelectTrigger id="current-status">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectGroup>
                                        {workItemStatuses.map((item) => (
                                            <SelectItem key={item.value} value={item.value}>
                                                {item.label}
                                            </SelectItem>
                                        ))}
                                    </SelectGroup>
                                </SelectContent>
                            </Select>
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
