import { useEffect, useRef } from "react";
import { Field, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { z } from "zod";
import { useForm } from "@tanstack/react-form";
import { useShallow } from "zustand/react/shallow";

import { usePlanningAppStore, type PlanningAppState } from "./store/store.ts";

function clickedOutsideDOMElement(e: MouseEvent, element: Element): boolean {
    const coords = element.getBoundingClientRect();

    const onTarget: boolean =
        e.clientX > coords.left && e.clientX < coords.right && e.clientY > coords.top && e.clientY < coords.bottom;
    return !onTarget;
}

function clickedOutsideDOMElements(e: MouseEvent, elements: Element[]): boolean {
    return elements.every((element) => clickedOutsideDOMElement(e, element));
}

function selector(state: PlanningAppState) {
    return {
        graphs: state.graphs,
    };
}

type GraphRenameInputProps = {
    renamingExistingGraphId: string;
    setRenamingExistingGraphId: (value: React.SetStateAction<string | null>) => void;
};

export function GraphRenameInput({ renamingExistingGraphId, setRenamingExistingGraphId }: GraphRenameInputProps) {
    const { graphs } = usePlanningAppStore(useShallow(selector));
    console.log("graphs:", graphs);

    const clickTargetRef = useRef<HTMLDivElement | null>(null);
    const isFirstClick = useRef<boolean>(true);

    const formSchema = z.object({
        title: z
            .string()
            .nonempty("Graph title cannot be empty.")
            .refine(
                (currentTitle) => {
                    const result = graphs.find(
                        (graph) => graph.id !== renamingExistingGraphId && graph.name === currentTitle,
                    );
                    return result === undefined;
                },
                {
                    error: "A graph with the same name already exists. Please choose a different name.",
                },
            ),
    });

    const defaultValues: z.infer<typeof formSchema> = {
        title: usePlanningAppStore.getState().getGraphNameById(renamingExistingGraphId) ?? "",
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

            // user renames an existing graph
            usePlanningAppStore.getState().renameGraph(renamingExistingGraphId, value.title);
            setRenamingExistingGraphId(null);
        },
    });

    useEffect(() => {
        function handlePressEscapeKey(e: KeyboardEvent): void {
            if (e.key === "Escape" || e.key === "Esc") {
                setRenamingExistingGraphId(null);
            }
        }

        function handleClicksOutsideComponent(e: MouseEvent): void {
            // if user clicks on outside Input Box:
            // - if graph title is empty: remove <input>
            // - else:
            // 	- check whether two graphs have the same name. If so, tell user to rename again
            if (clickTargetRef.current === null) {
                return;
            }

            if (isFirstClick.current) {
                isFirstClick.current = false;
                return;
            }

            if (clickedOutsideDOMElements(e, [clickTargetRef.current])) {
                form.handleSubmit();
            }
        }

        const controller = new AbortController();
        const options = { signal: controller.signal };
        window.addEventListener("keydown", handlePressEscapeKey, options);
        document.addEventListener("click", handleClicksOutsideComponent, options);

        return () => controller.abort();
    }, []);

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
