import * as React from "react";

import { useIsMobile } from "@/hooks/use-mobile";
import { Button } from "@/components/ui/button";
import { Settings } from "lucide-react";
import {
    Drawer,
    DrawerClose,
    DrawerContent,
    DrawerDescription,
    DrawerFooter,
    DrawerHeader,
    DrawerTitle,
    DrawerTrigger,
} from "@/components/ui/drawer";
import { Switch } from "@/components/ui/switch";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { useForm } from "@tanstack/react-form";
import { useShallow } from "zustand/react/shallow";

import { SettingsButton } from "./SettingsButton.tsx";
import { usePlanningAppStore, type PlanningAppState } from "./store/store.ts";

function selector(state: PlanningAppState) {
    return {
        isApplyColor: state.isApplyColor,
        isAutoLayout: state.isAutoLayout,
        setApplyColor: state.setApplyColor,
        setAutoLayout: state.setAutoLayout,
        updateLayout: state.updateLayout,
    };
}

export function SettingsDrawer() {
    const [open, setOpen] = React.useState(false);
    const isMobile = useIsMobile();

    const { isApplyColor, isAutoLayout, setApplyColor, setAutoLayout, updateLayout } = usePlanningAppStore(
        useShallow(selector),
    );

    const form = useForm({
        defaultValues: {
            applyColor: isApplyColor,
            autoLayout: isAutoLayout,
        },
        onSubmit: ({ value }) => {
            // TanStack Form's onSubmit
            setApplyColor(value.applyColor);
            setAutoLayout(value.autoLayout);
            updateLayout(usePlanningAppStore.getState().nodes, usePlanningAppStore.getState().edges);
            setOpen(false);
        },
    });

    function handleConfirm() {
        setOpen(false);
        // TODO:
        // 1. save settings to local state

        // 2. save settings to database
    }

    return (
        <Drawer
            open={open}
            onOpenChange={setOpen}
            showSwipeHandle={isMobile}
            swipeDirection={isMobile ? "down" : "right"}
        >
            <DrawerTrigger
                render={
                    <Button variant="outline" size="icon-lg">
                        <Settings />
                    </Button>
                }
            />
            <DrawerContent>
                <form
                    onSubmit={(e) => {
                        // HTML form's onSubmit
                        e.preventDefault();
                        form.handleSubmit();
                    }}
                >
                    <DrawerHeader>
                        <DrawerTitle>Settings</DrawerTitle>
                    </DrawerHeader>
                    <FieldGroup>
                        <form.Field name="applyColor">
                            {(field) => {
                                return (
                                    <Field>
                                        <FieldLabel htmlFor={field.name}>Apply colouring</FieldLabel>
                                        <Switch
                                            id={field.name}
                                            checked={field.state.value}
                                            onCheckedChange={field.handleChange}
                                        />
                                    </Field>
                                );
                            }}
                        </form.Field>
                        <form.Field name="autoLayout">
                            {(field) => {
                                return (
                                    <Field>
                                        <FieldLabel htmlFor={field.name}>
                                            Automatically reposition nodes after each action
                                        </FieldLabel>
                                        <Switch
                                            id={field.name}
                                            checked={field.state.value}
                                            onCheckedChange={field.handleChange}
                                        />
                                    </Field>
                                );
                            }}
                        </form.Field>
                    </FieldGroup>
                    <DrawerFooter>
                        <Button type="submit" onClick={handleConfirm} className="h-[34px]">
                            Save changes
                        </Button>
                        <DrawerClose render={<Button variant="outline">Cancel</Button>} />
                    </DrawerFooter>
                </form>
            </DrawerContent>
        </Drawer>
    );
}
