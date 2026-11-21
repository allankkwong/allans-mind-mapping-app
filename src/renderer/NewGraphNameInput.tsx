import { useEffect, useEffectEvent, useRef } from "react";
import { Field, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { z } from "zod";
import { useForm } from "@tanstack/react-form";
import { useShallow } from "zustand/react/shallow";
import { useHotkeys, useHotkeysContext } from "react-hotkeys-hook";

import { usePlanningAppStore, type PlanningAppState } from "./store/store.ts";
import { clickedOutsideDOMElements } from "@/renderer/utils/clickedOutsideDOMElements.ts";
import { Key } from "@/types/key.ts";
import { Scope } from "@/types/scope.ts";

function selector(state: PlanningAppState) {
    return {
        graphs: state.graphs,
    };
}

type GraphRenameInputProps = {
    setEditingNewGraphTitle: (value: React.SetStateAction<boolean>) => void;
    addGraphButtonRef: React.RefObject<HTMLButtonElement | null>;
};

export function NewGraphNameInput({ setEditingNewGraphTitle, addGraphButtonRef }: GraphRenameInputProps) {
    const { graphs } = usePlanningAppStore(useShallow(selector));
    const clickTargetRef = useRef<HTMLDivElement>(null);

    const formSchema = z.object({
        title: z
            .string()
            .nonempty("Graph title cannot be empty.")
            .refine(
                (currentTitle) => {
                    const result = graphs.find((graph) => graph.title === currentTitle);
                    return result === undefined;
                },
                {
                    error: "Another graph with the same title already exists. Please rename.",
                },
            ),
    });

    const defaultValues: z.infer<typeof formSchema> = {
        title: "",
    };

    const form = useForm({
        defaultValues: defaultValues,
        validators: {
            onSubmit: formSchema,
        },
        onSubmit: ({ value }) => {
            // if user hits "Enter":
            // - if graph title is empty: add warning underneath to tell user to enter a graph title
            // - else:
            // 	- check whether two graphs have the same name. If so, tell user to rename again
            usePlanningAppStore.getState().createNewGraph(value.title.trim());
            setEditingNewGraphTitle(false);

            // FIXME: adding new graph then quit app doesn't prompt the app to ask user if he wants to save or not
        },
    });

    // --------------------------------------------------------------------------------------------------
    const handleClicksOutsideComponent = useEffectEvent((e: MouseEvent) => {
        if (clickTargetRef.current === null || addGraphButtonRef.current === null) {
            return;
        }

        if (clickedOutsideDOMElements(e, clickTargetRef.current, addGraphButtonRef.current)) {
            if (form.getFieldValue("title").length === 0) {
                setEditingNewGraphTitle(false);
            } else {
                form.handleSubmit();
            }
        }
    });

    useEffect(() => {
        const controller = new AbortController();
        const options = { signal: controller.signal };
        document.addEventListener("click", handleClicksOutsideComponent, options);

        return () => controller.abort();
    }, []);

    // --------------------------------------------------------------------------------------------------
    const { enableScope, disableScope } = useHotkeysContext();

    useEffect(() => {
        enableScope(Scope.NewGraphNameInput);
        disableScope(Scope.LeftSidebar);
        return () => {
            enableScope(Scope.LeftSidebar);
            disableScope(Scope.NewGraphNameInput);
        };
    }, [enableScope, disableScope]);

    useHotkeys(Key.Escape, () => setEditingNewGraphTitle(false), {
        scopes: Scope.NewGraphNameInput,
        enableOnFormTags: ["input"],
    });

    return (
        <form
            onSubmit={(e) => {
                // HTML form's onSubmit
                e.preventDefault();
                form.handleSubmit();
            }}
        >
            <form.Field name="title">
                {(field) => {
                    const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid;
                    return (
                        <Field ref={clickTargetRef}>
                            <Input
                                id={field.name}
                                name={field.name}
                                value={field.state.value}
                                onChange={(e) => field.handleChange(e.target.value)}
                                onBlur={field.handleBlur}
                                aria-invalid={isInvalid}
                                autoFocus={true}
                            />
                            {isInvalid && <FieldError errors={field.state.meta.errors} />}
                        </Field>
                    );
                }}
            </form.Field>
        </form>
    );
}
