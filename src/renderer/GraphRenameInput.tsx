import { RefObject, useEffect, useEffectEvent, useRef } from "react";
import { Field, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { z } from "zod";
import { useForm } from "@tanstack/react-form";
import { useShallow } from "zustand/react/shallow";
import { useHotkeys, useHotkeysContext } from "react-hotkeys-hook";

import { usePlanningAppStore, type PlanningAppState } from "./store/planningAppStore.ts";
import { clickedOutsideDOMElements } from "@/renderer/utils/clickedOutsideDOMElements.ts";
import { Key } from "@/types/key.ts";
import { Scope } from "@/types/scope.ts";

function selector(state: PlanningAppState) {
    return {
        graphs: state.graphs,
    };
}

type GraphRenameInputProps = {
    renamingExistingGraphId: string;
    isCreatedByMouseClickRef: RefObject<boolean | null>;
    setSelectedGraphId: (value: React.SetStateAction<string | null>) => void;
};

export function GraphRenameInput({
    renamingExistingGraphId,
    isCreatedByMouseClickRef,
    setSelectedGraphId,
}: GraphRenameInputProps) {
    const { graphs } = usePlanningAppStore(useShallow(selector));
    const clickTargetRef = useRef<HTMLDivElement | null>(null);
    const isFirstClick = useRef<boolean>(true);

    const formSchema = z.object({
        title: z
            .string()
            .nonempty("Graph title cannot be empty.")
            .refine(
                (currentTitle) => {
                    const result = graphs.find(
                        (graph) =>
                            graph.id !== renamingExistingGraphId && graph.title === currentTitle && !graph.isDeleted,
                    );
                    return result === undefined;
                },
                {
                    error: "A graph with the same title already exists. Please choose a different title.",
                },
            ),
    });

    const defaultValues: z.infer<typeof formSchema> = {
        title: usePlanningAppStore.getState().getGraphTitleById(renamingExistingGraphId) ?? "",
    };

    const form = useForm({
        defaultValues: defaultValues,
        validators: {
            onSubmit: formSchema,
        },
        onSubmit: ({ value }) => {
            usePlanningAppStore.getState().renameGraph(renamingExistingGraphId, value.title.trim());

            usePlanningAppStore.setState({ renamingExistingGraphId: null });
            setSelectedGraphId(null);
        },
    });

    // --------------------------------------------------------------------------------------------------
    const handleClicksOutsideComponent = useEffectEvent((e: MouseEvent) => {
        if (clickTargetRef.current === null) {
            return;
        }

        if (isCreatedByMouseClickRef.current === null) {
            throw new Error("ERROR in GraphRenameInput.tsx: isCreatedByMouseClickRef.current === null");
        }

        if (isFirstClick.current && isCreatedByMouseClickRef.current) {
            isFirstClick.current = false;
            return;
        }

        if (clickedOutsideDOMElements(e, clickTargetRef.current)) {
            if (form.getFieldValue("title").length === 0) {
                // abort task if <input> field is empty
                usePlanningAppStore.setState({ renamingExistingGraphId: null });
                setSelectedGraphId(null);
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
        enableScope(Scope.GraphRenameInput);
        disableScope(Scope.LeftSidebar);
        return () => {
            enableScope(Scope.LeftSidebar);
            disableScope(Scope.GraphRenameInput);
        };
    }, [enableScope, disableScope]);

    useHotkeys(Key.Escape, () => usePlanningAppStore.setState({ renamingExistingGraphId: null }), {
        scopes: Scope.GraphRenameInput,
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
