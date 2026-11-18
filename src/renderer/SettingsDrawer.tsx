import { useState } from "react";
import { useIsMobile } from "@/hooks/use-mobile";
import { Button } from "@/components/ui/button";
import { Settings } from "lucide-react";
import {
    Drawer,
    DrawerClose,
    DrawerContent,
    DrawerFooter,
    DrawerHeader,
    DrawerTitle,
    DrawerTrigger,
} from "@/components/ui/drawer";
import { Switch } from "@/components/ui/switch";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useForm } from "@tanstack/react-form";
import { useShallow } from "zustand/react/shallow";
import { useHotkeys, useHotkeysContext } from "react-hotkeys-hook";

import { usePlanningAppStore, type PlanningAppState } from "./store/store.ts";
import { Direction } from "@/types/direction.ts";
import { Key } from "@/types/key.ts";
import { Scope } from "@/types/scope.ts";

function selector(state: PlanningAppState) {
    return {
        settings: state.settings,
    };
}

export function SettingsDrawer() {
    const [isSettingsDrawerOpen, setSettingsDrawerOpen] = useState<boolean>(false);
    const isMobile = useIsMobile();

    const { settings } = usePlanningAppStore(useShallow(selector));

    const form = useForm({
        defaultValues: settings,
        onSubmit: ({ value }) => {
            // TanStack Form's onSubmit
            usePlanningAppStore.getState().setSettings(value);
            setSettingsDrawerOpen(false);
        },
    });

    function handlePressEnterKey() {
        form.handleSubmit();
    }
    useHotkeys(Key.Enter, handlePressEnterKey, { scopes: [Scope.SettingsDrawer] });
    const { enableScope, disableScope } = useHotkeysContext();

    return (
        <Drawer
            open={isSettingsDrawerOpen}
            onOpenChange={(open) => {
                setSettingsDrawerOpen(open);
                if (open) {
                    enableScope(Scope.SettingsDrawer);
                    disableScope(Scope.Graph);
                } else {
                    enableScope(Scope.Graph);
                    disableScope(Scope.SettingsDrawer);
                }
            }}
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
                                                value={Direction.LR}
                                                id={Direction.LR}
                                                aria-invalid={isInvalid}
                                            />
                                            <FieldLabel key={Direction.LR} htmlFor={Direction.LR}>
                                                Horizontal layout
                                            </FieldLabel>
                                        </Field>
                                        <Field orientation="horizontal" data-invalid={isInvalid}>
                                            <RadioGroupItem
                                                value={Direction.TB}
                                                id={Direction.TB}
                                                aria-invalid={isInvalid}
                                            />
                                            <FieldLabel key={Direction.TB} htmlFor={Direction.TB}>
                                                Vertical layout
                                            </FieldLabel>
                                        </Field>
                                    </RadioGroup>
                                );
                            }}
                        </form.Field>
                    </FieldGroup>
                    <DrawerFooter>
                        <Button type="submit" className="h-8.5">
                            OK
                        </Button>
                        <DrawerClose render={<Button variant="outline">Cancel</Button>} />
                    </DrawerFooter>
                </form>
            </DrawerContent>
        </Drawer>
    );
}
