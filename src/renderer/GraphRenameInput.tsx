import { SidebarMenuItem } from "@/components/ui/sidebar";
import { Field, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { z } from "zod";
import { useForm } from "@tanstack/react-form";
import { useEffect, useRef } from "react";

import { usePlanningAppStore } from "./store/store.ts";
import { Graph } from "@/types/schema.ts";

function clickedOutsideDOMElement(e: MouseEvent, element: Element): boolean {
    const coords = element.getBoundingClientRect();

    const onTarget: boolean =
        e.clientX > coords.left && e.clientX < coords.right && e.clientY > coords.top && e.clientY < coords.bottom;
    return !onTarget;
}

function clickedOutsideDOMElements(e: MouseEvent, elements: Element[]): boolean {
    return elements.every((element) => clickedOutsideDOMElement(e, element));
}

type GraphRenameInputProps = {
    graphs: Graph[];
    isNamingNewGraph: boolean;
    setNamingNewGraph: (value: React.SetStateAction<boolean>) => void;
    addGraphButtonRef: React.RefObject<HTMLButtonElement | null>;
};

export function GraphRenameInput({
    graphs,
    isNamingNewGraph,
    setNamingNewGraph,
    addGraphButtonRef,
}: GraphRenameInputProps) {
    console.log("graphs:", graphs);
    const clickTargetRef = useRef<HTMLLIElement | null>(null);

    const formSchema = z.object({
        title: z
            .string()
            .nonempty("Graph title cannot be empty.")
            .refine((currentTitle) => graphs.find((graph) => graph.name === currentTitle) === undefined, {
                error: "A graph with the same name already exists. Please choose a different name.",
            }),
    });

    const defaultValues: z.infer<typeof formSchema> = {
        title: "",
    };

    const form = useForm({
        defaultValues: defaultValues,
        validators: {
            // onBlur: formSchema,
            onSubmit: formSchema,
        },
        onSubmit: ({ value }) => {
            // if user hits "Enter":
            // - if graph title is empty: add warning underneath to tell user to enter a graph title
            // - else:
            // 	- check whether two graphs have the same name. If so, tell user to rename again
            // TODO: Also handle case where user renames an existing graph
            usePlanningAppStore.getState().createNewGraph(value.title);
            setNamingNewGraph(false);
        },
    });

    useEffect(() => {
        function handlePressEscapeKey(e: KeyboardEvent): void {
            if (isNamingNewGraph && (e.key === "Escape" || e.key === "Esc")) {
                setNamingNewGraph(false);
            }
        }

        function handleClicksOutsideComponent(e: MouseEvent): void {
            // if user clicks on outside Input Box:
            // - if graph title is empty: remove <input>
            // - else:
            // 	- check whether two graphs have the same name. If so, tell user to rename again
            if (clickTargetRef.current === null || addGraphButtonRef.current === null || !isNamingNewGraph) {
                return;
            }

            if (clickedOutsideDOMElements(e, [clickTargetRef.current, addGraphButtonRef.current])) {
                const graphTitle: string = form.getFieldValue("title");
                if (graphTitle.length > 0) {
                    usePlanningAppStore.getState().createNewGraph(graphTitle);
                }
                setNamingNewGraph(false);
            }
        }

        const controller = new AbortController();
        const options = { signal: controller.signal };
        window.addEventListener("keydown", handlePressEscapeKey, options);
        document.addEventListener("click", handleClicksOutsideComponent, options);

        return () => controller.abort();
    }, [isNamingNewGraph]);

    return (
        <SidebarMenuItem ref={clickTargetRef}>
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
                            <Field>
                                <Input
                                    id={field.name}
                                    name={field.name}
                                    value={field.state.value}
                                    onChange={(e) => field.handleChange(e.target.value)}
                                    onBlur={field.handleBlur}
                                    aria-invalid={isInvalid}
                                />
                                {isInvalid && <FieldError errors={field.state.meta.errors} />}
                            </Field>
                        );
                    }}
                </form.Field>
            </form>
        </SidebarMenuItem>
    );
}
