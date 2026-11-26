import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldLabel } from "@/components/ui/field.tsx";
import { useDebouncedCallback } from "use-debounce";
import { useShallow } from "zustand/react/shallow";

import { usePlanningAppStore, type PlanningAppState } from "./store/planningAppStore.ts";
import { clickedOutsideDOMElements } from "@/renderer/utils/clickedOutsideDOMElements.ts";
import { Key } from "@/types/key.ts";
import { useHotkeys } from "react-hotkeys-hook";
import { Scope } from "@/types/scope.ts";
import { type MatchingNodeData } from "@/types/schema.ts";
// import { useSearchBarStore } from "./store/searchBarStore.ts";
import { useSearchBarContext } from "./store/searchBarContext.ts";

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

    const nodeIdToSelectRef = useSearchBarContext();

    function performLocalSearch(keyword: string): void {
        if (keyword.length === 0) {
            setMatchingNodeData([]);
            return;
        }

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
        if (keyword.length === 0) {
            setMatchingNodeData([]);
            return;
        }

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

    function handleSelectSearchResult(selectedNodeId: string, graphId: string): void {
        const state = usePlanningAppStore.getState();
        if (graphId === state.activeGraphId) {
            // that node gets "selected" state. All other nodes lose selected state
            const nodes = state.nodes;

            usePlanningAppStore.setState({
                nodes: nodes.map((node) => {
                    return {
                        ...node,
                        selected: node.id === selectedNodeId,
                    };
                }),
            });
            usePlanningAppStore.setState({ isSearching: false });
        } else {
            state.switchGraph(graphId);
            usePlanningAppStore.setState({ isSearching: false });
            nodeIdToSelectRef.current = selectedNodeId;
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

    function handleCheckedChange(checked: boolean) {
        setIsGlobalSearch(checked);
        setMatchingNodeData([]);
    }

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
                    <Checkbox id="global-search" checked={isGlobalSearch} onCheckedChange={handleCheckedChange} />
                    <FieldLabel htmlFor="global-search">Search all graphs</FieldLabel>
                </Field>
                <CommandInput
                    placeholder="Search nodes..."
                    value={keyword}
                    autoFocus={true}
                    onValueChange={(keyword) => {
                        setKeyword(keyword);
                        if (isGlobalSearch) {
                            debounced(keyword);
                        } else {
                            performLocalSearch(keyword);
                        }
                    }}
                />
                <CommandList>
                    {keyword.length > 0 && <CommandEmpty>No results found.</CommandEmpty>}
                    {renderResults()}
                </CommandList>
            </Command>
        </>
    );
}
