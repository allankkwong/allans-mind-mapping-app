import { useEffect, useEffectEvent, useLayoutEffect, useRef } from "react";
import { Field, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { z } from "zod";
import { useForm } from "@tanstack/react-form";
import { useShallow } from "zustand/react/shallow";
import { v7 as uuidv7 } from "uuid";

import { usePlanningAppStore, type PlanningAppState } from "./store/store.ts";
import { clickedOutsideDOMElements } from "@/renderer/utils/clickedOutsideDOMElements.ts";
import { createWorkItemNode, createNewDataObj, WorkItemNode } from "@/types/workItemNode.ts";
import { CurrentStatus } from "@/types/currentStatus.ts";
import { Key } from "@/types/key.ts";
import { useCreateNewNodeContext } from "./createNewNodeContext.ts";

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

export function NewNodeLabelInput() {
    const { nodes, nodeDefaultNameCount } = usePlanningAppStore(useShallow(selector));
    const { connectingNodeIdRef, isFromTargetHandleRef, connectingToNodePositionRef } = useCreateNewNodeContext();
    const clickTargetRef = useRef<HTMLDivElement | null>(null);
    const isFirstClick = useRef<boolean>(true);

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
            const regexp = /^New work item( \(\d+\))?$/;
            if (regexp.test(trimmedNodeLabel)) {
                usePlanningAppStore.setState({
                    nodeDefaultNameCount: nodeDefaultNameCount + 1,
                });
            }

            // add real node
            const newNode: WorkItemNode = createWorkItemNode(
                uuidv7(),
                createNewDataObj(trimmedNodeLabel, "", CurrentStatus.UNRESOLVED),
            );
            newNode.selected = true; // FIXME: doesn't work (select the newly created node on graph)

            if (connectingNodeIdRef.current === null) {
                throw new Error("ERROR in NewNodeLabelInput.tsx: connectingNodeIdRef.current === null");
            }
            if (connectingToNodePositionRef.current === null) {
                throw new Error("ERROR in NewNodeLabelInput.tsx: connectingToNodePositionRef.current === null");
            }
            if (isFromTargetHandleRef.current === null) {
                throw new Error("ERROR in NewNodeLabelInput.tsx: isFromTargetHandleRef.current === null");
            }

            const connectingFromNode = usePlanningAppStore
                .getState()
                .nodes.find((node) => node.id === connectingNodeIdRef.current);
            if (connectingFromNode === undefined) {
                throw new Error(
                    "ERROR in NewNodeLabelInput.tsx: unable to find node with node.id === connectingNodeIdRef.current",
                );
            }
            console.log("nodes:", usePlanningAppStore.getState().nodes);
            usePlanningAppStore
                .getState()
                .addConnectedToNode(
                    connectingFromNode,
                    connectingToNodePositionRef.current,
                    isFromTargetHandleRef.current,
                );

            // remove temp node
            usePlanningAppStore.getState().removeTempNodesEdges(connectingNodeIdRef.current);
        },
    });

    const handleClicksOutsideComponent = useEffectEvent((e: MouseEvent) => {
        if (clickTargetRef.current === null) {
            return;
        }

        if (isFirstClick.current) {
            isFirstClick.current = false;
            return;
        }

        if (clickedOutsideDOMElements(e, clickTargetRef.current)) {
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

    function handleKeyDown(e: React.KeyboardEvent) {
        if (e.key === Key.Enter) {
            e.preventDefault();
            form.handleSubmit();
        } else if (e.key === Key.Escape) {
            e.preventDefault();

            if (connectingNodeIdRef.current === null) {
                throw new Error("ERROR in NewNodeLabelInput.tsx: connectingNodeIdRef.current === null");
            }
            usePlanningAppStore.getState().removeTempNodesEdges(connectingNodeIdRef.current);
        }
    }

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
                        <Field ref={clickTargetRef} onKeyDown={handleKeyDown}>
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
