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
import { Field, FieldGroup, FieldLabel, FieldContent, FieldTitle, FieldDescription } from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useForm } from "@tanstack/react-form";
import { useShallow } from "zustand/react/shallow";

import { SettingsButton } from "./SettingsButton.tsx";
import { usePlanningAppStore, type PlanningAppState } from "./store/store.ts";
import { Direction } from "@/types/direction.ts";

function selector(state: PlanningAppState) {
    return {
        settings: state.settings,
        setSettings: state.setSettings,
        updateLayout: state.updateLayout,
    };
}

export function SettingsDrawer() {
    const [open, setOpen] = React.useState(false);
    const isMobile = useIsMobile();

    const { settings, setSettings, updateLayout } = usePlanningAppStore(useShallow(selector));

    const form = useForm({
        defaultValues: settings,
        onSubmit: ({ value }) => {
            // TanStack Form's onSubmit
            console.log("value:", value);
            setSettings({ ...value });
            updateLayout(usePlanningAppStore.getState().nodes, usePlanningAppStore.getState().edges);
            setOpen(false);
        },
    });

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
                        <form.Field name="isApplyColor">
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
                        <form.Field name="isAutoLayout">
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
                        <form.Field name="direction">
                            {(field) => {
                                const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid;
                                return (
                                    <RadioGroup
                                        name={field.name}
                                        value={field.state.value}
                                        onValueChange={field.handleChange}
                                    >
                                        <Field orientation="horizontal" data-invalid={isInvalid}>
                                            <RadioGroupItem
                                                value={Direction.RL}
                                                id={Direction.RL}
                                                aria-invalid={isInvalid}
                                            />
                                            <FieldLabel key={Direction.RL} htmlFor={Direction.RL}>
                                                Horizontal layout
                                            </FieldLabel>
                                        </Field>
                                        <Field orientation="horizontal" data-invalid={isInvalid}>
                                            <RadioGroupItem
                                                value={Direction.BT}
                                                id={Direction.BT}
                                                aria-invalid={isInvalid}
                                            />
                                            <FieldLabel key={Direction.BT} htmlFor={Direction.BT}>
                                                Vertical layout
                                            </FieldLabel>
                                        </Field>
                                    </RadioGroup>
                                );
                            }}
                        </form.Field>
                    </FieldGroup>
                    <DrawerFooter>
                        <Button type="submit" className="h-[34px]">
                            Save changes
                        </Button>
                        <DrawerClose render={<Button variant="outline">Cancel</Button>} />
                    </DrawerFooter>
                </form>
            </DrawerContent>
        </Drawer>
    );
}
