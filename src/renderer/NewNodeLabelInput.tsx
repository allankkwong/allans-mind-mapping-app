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
import { useCreateNewNodeContext } from "./createNewNodeContext.ts";
import { Scope } from "@/types/scope.ts";
import { createNewDataObj, createWorkItemNode, WorkItemNode } from "@/types/workItemNode.ts";
import { CurrentStatus } from "@/types/currentStatus.ts";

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
    const {
        connectingNodeIdRef,
        isFromTargetHandleRef,
        connectingToNodePositionRef,
        isCreatedByMouseClickRef,
        isIsolatedNodeRef,
        selectedNodesIdRef,
    } = useCreateNewNodeContext();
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

            if (isIsolatedNodeRef.current === null) {
                throw new Error("ERROR in NewNodeLabelInput.tsx: isIsolatedNodeRef.current === null");
            }
            if (isCreatedByMouseClickRef.current === null) {
                throw new Error("ERROR in NewNodeLabelInput.tsx: isCreatedByMouseClickRef.current === null");
            }

            if (isIsolatedNodeRef.current) {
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
            } else {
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

                // remove temp node
                usePlanningAppStore.getState().removeTempNodeEdge();

                // create real node
                usePlanningAppStore
                    .getState()
                    .addConnectedToNode(
                        connectingFromNode,
                        connectingToNodePositionRef.current,
                        isFromTargetHandleRef.current,
                        trimmedNodeLabel,
                        isCreatedByMouseClickRef.current,
                    );
            }
        },
    });

    const handleClicksOutsideComponent = useEffectEvent((e: MouseEvent) => {
        if (clickTargetRef.current === null) {
            return;
        }

        if (isCreatedByMouseClickRef.current === null) {
            throw new Error("ERROR in NewNodeLabelInput.tsx: isCreatedByMouseClickRef.current === null");
        }

        if (isFirstClick.current && isCreatedByMouseClickRef.current) {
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

    const { enableScope, disableScope } = useHotkeysContext();

    useEffect(() => {
        enableScope(Scope.NewNodeLabelInput);
        disableScope(Scope.Graph);
        return () => {
            enableScope(Scope.Graph);
            disableScope(Scope.NewNodeLabelInput);
        };
    }, [enableScope, disableScope]);

    function handlePressEscKey() {
        if (connectingNodeIdRef.current === null) {
            throw new Error("ERROR in NewNodeLabelInput.tsx: connectingNodeIdRef.current === null");
        }
        usePlanningAppStore.getState().removeTempNodeEdge();
    }

    useHotkeys(Key.Escape, handlePressEscKey, { scopes: Scope.NewNodeLabelInput, enableOnFormTags: ["input"] });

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
