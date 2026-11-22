import { useEffect, useEffectEvent, useLayoutEffect, useRef } from "react";
import { Field, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { z } from "zod";
import { useForm } from "@tanstack/react-form";
import { useShallow } from "zustand/react/shallow";
import { useHotkeys, useHotkeysContext } from "react-hotkeys-hook";
import { v7 as uuidv7 } from "uuid";

import { usePlanningAppStore, type PlanningAppState } from "./store/store.ts";
import { clickedOutsideDOMElements } from "@/renderer/utils/clickedOutsideDOMElements.ts";
import { Key } from "@/types/key.ts";
import { useCreateNewIsolatedNodeContext } from "./createNewIsolatedNodeContext.ts";
import { Scope } from "@/types/scope.ts";
import { createNewDataObj, createWorkItemNode, WorkItemNode } from "@/types/workItemNode.ts";
import { CurrentStatus } from "@/types/currentStatus.ts";
import { createNewWorkItemRegex } from "./utils/createNewWorkItemRegex.ts";

function selector(state: PlanningAppState) {
    return {
        nodes: state.nodes,
        nodeDefaultNameCount: state.nodeDefaultNameCount,
    };
}
function getLabelSuffix(nodeDefaultNameCount: number): string {
    if (nodeDefaultNameCount === 0) {
        return "";
    } else {
        return ` (${nodeDefaultNameCount + 1})`;
    }
}

export function NewIsolatedNodeLabelInput() {
    const { nodes, nodeDefaultNameCount } = usePlanningAppStore(useShallow(selector));
    const { isCreatedByMouseClickRef, selectedNodesIdRef, addNodeButtonRef } = useCreateNewIsolatedNodeContext();
    const clickTargetRef = useRef<HTMLDivElement | null>(null);

    const formSchema = z.object({
        label: z
            .string()
            .nonempty("Node label cannot be empty.")
            .refine(
                (currentLabel) => {
                    const result = nodes.find((node) => node.data.label === currentLabel);
                    return result === undefined;
                },
                {
                    error: "Another node with the same label already exists. Please rename.",
                },
            ),
    });

    const defaultValues: z.infer<typeof formSchema> = {
        // Check whether there is another node with the label "New work item"
        label: `New work item${getLabelSuffix(nodeDefaultNameCount)}`,
    };

    const form = useForm({
        defaultValues: defaultValues,
        validators: {
            onSubmit: formSchema,
        },
        onSubmit: ({ value }) => {
            const trimmedNodeLabel = value.label.trim();
            const regexp = createNewWorkItemRegex();
            if (regexp.test(trimmedNodeLabel)) {
                usePlanningAppStore.setState({
                    nodeDefaultNameCount: nodeDefaultNameCount + 1,
                });
            }

            if (isCreatedByMouseClickRef.current === null) {
                throw new Error("ERROR in NewNodeLabelInput.tsx: isCreatedByMouseClickRef.current === null");
            }

            if (selectedNodesIdRef.current === null) {
                throw new Error("ERROR in NewNodeLabelInput.tsx: selectedNodesIdRef.current === null");
            }

            // remove temp node
            usePlanningAppStore.getState().removeTempNode();

            // create real node
            const newNode: WorkItemNode = createWorkItemNode(
                uuidv7(),
                createNewDataObj(trimmedNodeLabel, "", CurrentStatus.UNRESOLVED),
            );
            newNode.selected = true;
            usePlanningAppStore.getState().addNode(newNode, selectedNodesIdRef.current);
        },
    });

    const handleClicksOutsideComponent = useEffectEvent((e: MouseEvent) => {
        if (clickTargetRef.current === null) {
            throw new Error("ERROR in NewNodeLabelInput.tsx: clickTargetRef.current === null");
        }

        if (addNodeButtonRef.current === null) {
            throw new Error("ERROR in NewNodeLabelInput.tsx: addNodeButtonRef.current === null");
        }

        if (clickedOutsideDOMElements(e, clickTargetRef.current, addNodeButtonRef.current)) {
            form.handleSubmit();
        }
    });

    useEffect(() => {
        const controller = new AbortController();
        const options = { signal: controller.signal };
        document.addEventListener("click", handleClicksOutsideComponent, options);

        return () => controller.abort();
    }, []);

    const inputRef = useRef<HTMLInputElement>(null);
    useLayoutEffect(() => {
        if (inputRef.current === null) {
            return;
        }
        inputRef.current.focus();
    });

    const { activeScopes, enableScope, disableScope } = useHotkeysContext();
    const activeScopesRef = useRef(activeScopes);

    useLayoutEffect(() => {
        activeScopesRef.current = activeScopes;
    }, [activeScopes]);
    useEffect(() => {
        enableScope(Scope.NewIsolatedNodeLabelInput);
        disableScope(Scope.Graph);
        return () => {
            disableScope(Scope.NewIsolatedNodeLabelInput);

            // enableScope(Scope.Graph);
            console.log("activeScopesRef.current in NewIsolatedNodeLabelInput:", activeScopesRef.current);
            setTimeout(() => {
                console.log(
                    "activeScopesRef.current in NewIsolatedNodeLabelInput setTimeout:",
                    activeScopesRef.current,
                );
                if (activeScopesRef.current.length === 0) {
                    enableScope(Scope.Graph);
                }
            }, 0);
        };
    }, [enableScope, disableScope]);

    function handlePressEscKey() {
        usePlanningAppStore.getState().removeTempNodeEdge();
    }

    useHotkeys(Key.Escape, handlePressEscKey, { scopes: Scope.NewIsolatedNodeLabelInput, enableOnFormTags: ["input"] });

    return (
        <form
            onSubmit={(e) => {
                // HTML form's onSubmit
                e.preventDefault();
                form.handleSubmit();
            }}
        >
            <form.Field name="label">
                {(field) => {
                    const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid;
                    return (
                        <Field ref={clickTargetRef}>
                            <Input
                                ref={inputRef}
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
