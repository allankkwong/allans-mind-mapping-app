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
import { useHotkeys } from "react-hotkeys-hook";
import { useTheme } from "@/components/theme-provider";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Kbd } from "@/components/ui/kbd";

import { usePlanningAppStore, type PlanningAppState } from "./store/planningAppStore.ts";
import { Direction } from "@/types/direction.ts";
import { Key } from "@/types/key.ts";
import { Scope } from "@/types/scope.ts";
import { getColorMode } from "./utils/getColorMode.ts";
import { modifierKey } from "./utils/modifierKey.ts";

function selector(state: PlanningAppState) {
    return {
        settings: state.settings,
        isSettingsDrawerOpen: state.isSettingsDrawerOpen,
    };
}

export function SettingsDrawer() {
    const isMobile = useIsMobile();
    const { setTheme } = useTheme();

    const { settings, isSettingsDrawerOpen } = usePlanningAppStore(useShallow(selector));

    const form = useForm({
        defaultValues: settings,
        onSubmit: ({ value }) => {
            usePlanningAppStore.getState().setSettings(value);
            handleOpenChange(false);
            setTheme(getColorMode(value.isDarkMode));
        },
    });

    useHotkeys("mod+Comma", () => handleOpenChange(!isSettingsDrawerOpen));

    useHotkeys(Key.Enter, form.handleSubmit, {
        scopes: Scope.SettingsDrawer,
        enableOnFormTags: ["radio"],
    });

    function handleOpenChange(open: boolean) {
        // FIXME: when button is on focus and user hits Enter key to open SearchBar, if exactly one node is SELECTED,
        // FIXME: then that node's WorkItemDialog will open as well

        usePlanningAppStore.setState({ isSettingsDrawerOpen: open });
    }

    return (
        <Drawer
            open={isSettingsDrawerOpen}
            onOpenChange={handleOpenChange}
            showSwipeHandle={isMobile}
            swipeDirection={isMobile ? "down" : "right"}
        >
            <DrawerTrigger
                render={
                    <Tooltip>
                        <TooltipTrigger
                            render={
                                <Button variant="outline" size="icon-lg" onClick={() => handleOpenChange(true)}>
                                    <Settings />
                                </Button>
                            }
                        />
                        <TooltipContent side="bottom">
                            Open Settings Drawer <Kbd>{modifierKey} + Comma</Kbd>
                        </TooltipContent>
                    </Tooltip>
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
                    <FieldGroup className="p-4">
                        <form.Field name="isApplyColor">
                            {(field) => {
                                return (
                                    <Field className="flex-row">
                                        <Switch
                                            id={field.name}
                                            checked={field.state.value}
                                            onCheckedChange={field.handleChange}
                                        />
                                        <FieldLabel htmlFor={field.name}>Apply colouring</FieldLabel>
                                    </Field>
                                );
                            }}
                        </form.Field>
                        <form.Field name="isAutoLayout">
                            {(field) => {
                                return (
                                    <Field className="flex-row">
                                        <Switch
                                            id={field.name}
                                            checked={field.state.value}
                                            onCheckedChange={field.handleChange}
                                        />
                                        <FieldLabel htmlFor={field.name}>
                                            Automatically reposition nodes after each action
                                        </FieldLabel>
                                    </Field>
                                );
                            }}
                        </form.Field>
                        <form.Field name="isDarkMode">
                            {(field) => {
                                const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid;
                                return (
                                    <RadioGroup
                                        name={field.name}
                                        value={field.state.value}
                                        onValueChange={field.handleChange}
                                    >
                                        <Field orientation="horizontal" data-invalid={isInvalid}>
                                            <RadioGroupItem value={true} id="dark" aria-invalid={isInvalid} />
                                            <FieldLabel key="dark" htmlFor="dark">
                                                Dark mode
                                            </FieldLabel>
                                        </Field>
                                        <Field orientation="horizontal" data-invalid={isInvalid}>
                                            <RadioGroupItem value={false} id="light" aria-invalid={isInvalid} />
                                            <FieldLabel key="light" htmlFor="light">
                                                Light mode
                                            </FieldLabel>
                                        </Field>
                                    </RadioGroup>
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
