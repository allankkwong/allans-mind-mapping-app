import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldLabel } from "@/components/ui/field.tsx";
import { useQuery } from "@tanstack/react-query";
import { toast } from "@/components/ui/toast";
import { useDebouncedCallback } from "use-debounce";
import { useShallow } from "zustand/react/shallow";

import { usePlanningAppStore, type PlanningAppState } from "./store/store.ts";
import { clickedOutsideDOMElements } from "@/renderer/utils/clickedOutsideDOMElements.ts";
import { Key } from "@/types/key.ts";
import { useHotkeys } from "react-hotkeys-hook";
import { Scope } from "@/types/scope.ts";
import { type MatchingNodeData } from "@/types/schema.ts";

const DELAY = 250;

async function globalSearch(keyword: string): Promise<MatchingNodeData[]> {
    // TODO: add error handling
    return await window.electronAPI.globalSearch(keyword);
}

function selector(state: PlanningAppState) {
    return {
        isCtrlK: state.isCtrlK,
    };
}

export function SearchBar() {
    const { isCtrlK } = usePlanningAppStore(useShallow(selector));

    const clickTargetRef = useRef<HTMLDivElement>(null);

    const [keyword, setKeyword] = useState<string>("");
    const [matchingNodeData, setMatchingNodeData] = useState<MatchingNodeData[]>([]);

    const [isGlobalSearch, setIsGlobalSearch] = useState<boolean>(isCtrlK);

    const [isPending, setIsPending] = useState(false);
    const [error, setError] = useState<string | null>(null);

    function performLocalSearch(keyword: string): void {
        const activeGraphId = usePlanningAppStore.getState().activeGraphId;
        if (activeGraphId === null) {
            // TODO: add a message to inform user that you cannot do local search while no graphs are open???
            return;
        }

        const sanitizedKeyword = keyword.trim().toLowerCase();

        // find all matching nodes
        const matchingNodes: MatchingNodeData[] = usePlanningAppStore
            .getState()
            .nodes.filter((node) => node.data.label.includes(sanitizedKeyword))
            .map((node) => ({
                id: node.id,
                label: node.data.label,
                graphId: activeGraphId,
                graphTitle: "",
            }));
        setMatchingNodeData(matchingNodes); // display matching nodes in a menu
    }

    async function performGlobalSearch(keyword: string): Promise<void> {
        // global search
        try {
            setIsPending(true);
            setError(null);

            const matchingNodes: MatchingNodeData[] = await globalSearch(keyword);
            setMatchingNodeData(matchingNodes); // display matching nodes in a menu
        } catch (e) {
            console.error(e);
            const errorDescription = e instanceof Error ? `${e.name}: ${e.message}` : String(e);
            setError(errorDescription);
        } finally {
            setIsPending(false);
        }
    }

    const debounced = useDebouncedCallback(performGlobalSearch, DELAY);

    function handleSelectSearchResult(nodeId: string, graphId: string): void {
        if (graphId === usePlanningAppStore.getState().activeGraphId) {
            // that node gets "selected" state. All other nodes lose selected state
            const nodes = usePlanningAppStore.getState().nodes;

            usePlanningAppStore.setState({
                nodes: nodes.map((node) => {
                    return {
                        ...node,
                        selected: node.id === nodeId,
                    };
                }),
            });
            usePlanningAppStore.setState({ isSearching: false });
        } else {
            usePlanningAppStore.getState().switchGraph(graphId);
            // TODO: handle select that node
        }
    }

    useHotkeys(Key.Escape, () => usePlanningAppStore.setState({ isSearching: false }), {
        scopes: Scope.SearchBar,
        enableOnFormTags: ["input"],
    });

    const handleClicksOutsideComponent = useEffectEvent((e: MouseEvent) => {
        if (clickTargetRef.current === null) {
            return;
        }

        if (clickedOutsideDOMElements(e, clickTargetRef.current)) {
            usePlanningAppStore.setState({ isSearching: false });
        }
    });

    useEffect(() => {
        const controller = new AbortController();
        const options = { signal: controller.signal };
        document.addEventListener("click", handleClicksOutsideComponent, options);

        return () => controller.abort();
    }, []);

    function renderResults() {
        if (isPending) {
            return <span>Loading...</span>;
        }

        if (error) {
            return <span>{error}</span>;
        }

        return matchingNodeData.map((nodeData) => (
            <CommandItem
                key={nodeData.id}
                value={nodeData.id}
                onSelect={(value) => handleSelectSearchResult(value, nodeData.graphId)}
                className="flex"
            >
                <span className="flex-1">{nodeData.label}</span>
                <span className="flex-none text-gray-500">{nodeData.graphTitle}</span>
            </CommandItem>
        ));
    }

    return (
        <>
            <Command ref={clickTargetRef} shouldFilter={false}>
                <Field orientation="horizontal" className="p-1">
                    <Checkbox id="global-search" checked={isGlobalSearch} onCheckedChange={setIsGlobalSearch} />
                    <FieldLabel htmlFor="global-search">Search all graphs</FieldLabel>
                </Field>
                <CommandInput
                    placeholder="Search nodes..."
                    value={keyword}
                    autoFocus={true}
                    onFocus={() => {
                        // TODO: think what should I do for global search
                        if (!isGlobalSearch) {
                            // I want it to render all CommandItem even before i start typing
                            performLocalSearch(keyword);
                        }
                    }}
                    onValueChange={(keyword) => {
                        if (isGlobalSearch) {
                            setKeyword(keyword);
                            debounced(keyword);
                        } else {
                            setKeyword(keyword);
                            performLocalSearch(keyword);
                        }
                    }}
                />
                <CommandList>
                    <CommandEmpty>No results found.</CommandEmpty>
                    {renderResults()}
                </CommandList>
            </Command>
        </>
    );
}
