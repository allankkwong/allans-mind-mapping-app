import { SidebarMenuItem } from "@/components/ui/sidebar";
import { Field, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { z } from "zod";
import { useForm } from "@tanstack/react-form";

import { usePlanningAppStore } from "./store/store.ts";
import { Graph } from "@/types/schema.ts";

type GraphRenameInputProps = {
    graphs: Graph[];
};

export function GraphRenameInput({ graphs }: GraphRenameInputProps) {
    console.log("graphs:", graphs);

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
            // TODO:
            // 1. when user hits "Enter", create new graph
            // 2. when user loses focus, also create new graph (how???)
            // TODO: Also handle case where user renames an existing graph
            usePlanningAppStore.getState().createNewGraph(value.title);

            // TODO:
            // 2. create new row with <input> (text is empty)
            // if user clicks on outside:
            // - if graph title is empty: remove <input>
            // - else:
            // 	- check whether two graphs have the same name. If so, tell user to rename again

            // if user hits "Enter":
            // - if graph title is empty: add warning underneath to tell user to enter a graph title
            // - else:
            // 	- check whether two graphs have the same name. If so, tell user to rename again

            // 3. user type in graph title
            // 4. user hit enter
            // 5. create new graph -> re-renders list of items
            // 6. removes input field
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
