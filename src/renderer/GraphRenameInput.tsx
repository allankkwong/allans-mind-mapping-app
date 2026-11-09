import { SidebarMenuItem } from "@/components/ui/sidebar";
import { Field, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { z } from "zod";
import { useForm } from "@tanstack/react-form";
import { useEffect, useState } from "react";

import { usePlanningAppStore } from "./store/store.ts";
import { Graph } from "@/types/schema.ts";

type GraphRenameInputProps = {
    graphs: Graph[];
    setNamingNewGraph: (value: React.SetStateAction<boolean>) => void;
};

export function GraphRenameInput({ graphs, setNamingNewGraph }: GraphRenameInputProps) {
    console.log("graphs:", graphs);

    useEffect(() => {
        function handlePressEscapeKey(e: KeyboardEvent) {
            if (e.key === "Escape" || e.key === "Esc") {
                setNamingNewGraph(false);
            }
        }

        const controller = new AbortController();
        window.addEventListener("keydown", handlePressEscapeKey, { signal: controller.signal });

        return () => controller.abort();
    }, []);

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
            // if user clicks on outside:
            // - if graph title is empty: remove <input>
            // - else:
            // 	- check whether two graphs have the same name. If so, tell user to rename again
        },
    });
    return (
        <SidebarMenuItem>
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
