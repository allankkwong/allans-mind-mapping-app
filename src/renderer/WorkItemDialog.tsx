import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useShallow } from "zustand/react/shallow";
import { z } from "zod";
import { useForm } from "@tanstack/react-form";
import { isLeafNode } from "./utils/isLeafNode.ts";

import { usePlanningAppStore, type PlanningAppState } from "./store/store.ts";
import { CurrentStatus } from "@/types/currentStatus.ts";
import { setWorkItemCurrentStatus } from "@/renderer/utils/setWorkItemCurrentStatus.ts";

import type { WorkItemNode } from "@/types/workItemNode.ts";

const workItemStatuses = [CurrentStatus.UNRESOLVED, CurrentStatus.RESOLVED, CurrentStatus.LATER];

const selector = (state: PlanningAppState) => ({
    edges: state.edges,
    updateLayout: state.updateLayout,
    updateNodeContent: state.updateNodeContent,
});

type WorkItemDialogProps = {
    isDialogOpen: boolean;
    doubleClickedNode: WorkItemNode | null;
    onOpenChange: (newIsOpen: boolean) => void;
};

export function WorkItemDialog({ isDialogOpen, doubleClickedNode, onOpenChange }: WorkItemDialogProps) {
    const { edges, updateLayout, updateNodeContent } = usePlanningAppStore(useShallow(selector));

    const form = useForm({
        defaultValues: {
            label: doubleClickedNode?.data.label ?? "",
            notes: doubleClickedNode?.data.notes ?? "",
            currentStatus: doubleClickedNode?.data.currentStatus ?? CurrentStatus.UNRESOLVED,
        },
        onSubmit: ({ value }) => {
            // TanStack Form's onSubmit
            if (doubleClickedNode === null) {
                console.error("Error: doubleClickedNode should NOT be null when form is submitted.");
            } else {
                // const dataObj = doubleClickedNode.data;
                // dataObj.label = value.label;
                // dataObj.notes = value.notes;
                // dataObj.currentStatus = value.currentStatus;
                updateNodeContent(doubleClickedNode, value.label, value.notes, value.currentStatus);

                // setWorkItemCurrentStatus(
                //     doubleClickedNode,
                //     CurrentStatus.UNRESOLVED,
                //     usePlanningAppStore.getState().nodes,
                //     usePlanningAppStore.getState().edges,
                // );
                // updateLayout(usePlanningAppStore.getState().nodes, usePlanningAppStore.getState().edges);

                onOpenChange(false);
            }
        },
    });

    if (doubleClickedNode !== null) {
        // Reset the form with data of the double clicked node,
        // otherwise the form will always display data of the first double clicked node.
        // This is necessary because Tanstack Form doesn't re-render its form fields unless
        // we subscribe or listen to the form fields
        form.reset({
            label: doubleClickedNode.data.label,
            notes: doubleClickedNode.data.notes,
            currentStatus: doubleClickedNode.data.currentStatus,
        });
    }

    return (
        <Dialog open={isDialogOpen} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-sm">
                <form
                    onSubmit={(e) => {
                        // (B) HTML form's onSubmit
                        e.preventDefault();
                        form.handleSubmit();
                    }}
                >
                    <DialogHeader>
                        <DialogTitle>Edit Work Item</DialogTitle>
                    </DialogHeader>
                    <FieldGroup>
                        <form.Field
                            name="label"
                            validators={{
                                onChange: ({ value }) => {
                                    if (value.length === 0) {
                                        return "Work item name cannot be empty.";
                                    }
                                },
                            }}
                        >
                            {(field) => {
                                return (
                                    <Field>
                                        <FieldLabel htmlFor={field.name}>Work Item Description</FieldLabel>
                                        <Input
                                            id={field.name}
                                            name={field.name}
                                            value={field.state.value}
                                            onChange={(e) => field.handleChange(e.target.value)}
                                            onBlur={field.handleBlur}
                                        />
                                        {!field.state.meta.isValid && (
                                            <div className="mt-2 text-red-500" role="alert">
                                                {field.state.meta.errors.join(", ")}
                                            </div>
                                        )}
                                    </Field>
                                );
                            }}
                        </form.Field>

                        <form.Field name="notes">
                            {(field) => {
                                return (
                                    <Field>
                                        <FieldLabel htmlFor={field.name}>Notes</FieldLabel>
                                        <Textarea
                                            id={field.name}
                                            name={field.name}
                                            value={field.state.value}
                                            onChange={(e) => field.handleChange(e.target.value)}
                                            onBlur={field.handleBlur}
                                            placeholder="Enter your notes here."
                                        />
                                    </Field>
                                );
                            }}
                        </form.Field>

                        <form.Field name="currentStatus">
                            {(field) => {
                                return (
                                    <Field>
                                        <FieldLabel htmlFor={field.name}>(Leaf nodes only) Current status</FieldLabel>
                                        <Select
                                            onValueChange={(value) => {
                                                if (value !== null) {
                                                    field.handleChange(value);
                                                }
                                            }}
                                            value={field.state.value}
                                            disabled={
                                                doubleClickedNode === null
                                                    ? true
                                                    : !isLeafNode(edges, doubleClickedNode.id)
                                            }
                                        >
                                            <SelectTrigger id={field.name}>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectGroup>
                                                    {workItemStatuses.map((status) => (
                                                        <SelectItem key={status} value={status}>
                                                            {status}
                                                        </SelectItem>
                                                    ))}
                                                </SelectGroup>
                                            </SelectContent>
                                        </Select>
                                    </Field>
                                );
                            }}
                        </form.Field>
                    </FieldGroup>
                    <DialogFooter>
                        <DialogClose render={<Button variant="outline">Cancel</Button>} />
                        <Button type="submit">Save changes</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
