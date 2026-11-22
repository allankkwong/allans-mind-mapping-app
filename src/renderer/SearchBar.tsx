import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from "@/components/ui/command";

import { usePlanningAppStore } from "./store/store.ts";
import { WorkItemNode } from "@/types/workItemNode";
import { clickedOutsideDOMElements } from "@/renderer/utils/clickedOutsideDOMElements.ts";
import { Key } from "@/types/key.ts";
import { useHotkeys, useHotkeysContext } from "react-hotkeys-hook";
import { Scope } from "@/types/scope.ts";

// type SearchBarProps = {
//     setSearching: (value: React.SetStateAction<boolean>) => void;
// };

// export function SearchBar({ setSearching }: SearchBarProps) {
export function SearchBar() {
    const clickTargetRef = useRef<HTMLDivElement>(null);

    const [keyword, setKeyword] = useState<string>("");
    const [matchingNodes, setMatchingNodes] = useState<WorkItemNode[]>([]);

    function performSearch(keyword: string) {
        const sanitizedKeyword = keyword.trim().toLowerCase();

        // find all matching nodes
        const matchingNodes: WorkItemNode[] = usePlanningAppStore
            .getState()
            .nodes.filter((node) => node.data.label.includes(sanitizedKeyword));
        setMatchingNodes(matchingNodes); // display matching nodes in a menu
    }

    function handleSelectSearchResult(nodeId: string): void {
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
        // setSearching(false);
        usePlanningAppStore.setState({
            isSearching: false,
        });
    }

    // const { enableScope, disableScope } = useHotkeysContext();

    // useEffect(() => {
    //     enableScope(Scope.SearchBar);
    //     disableScope(Scope.Graph);
    //     return () => {
    //         enableScope(Scope.Graph);
    //         disableScope(Scope.SearchBar);
    //     };
    // }, [enableScope, disableScope]);

    // useHotkeys(Key.Escape, () => setSearching(false), { scopes: Scope.SearchBar, enableOnFormTags: ["input"] });
    useHotkeys(
        Key.Escape,
        () =>
            usePlanningAppStore.setState({
                isSearching: false,
            }),
        { scopes: Scope.SearchBar, enableOnFormTags: ["input"] },
    );

    const handleClicksOutsideComponent = useEffectEvent((e: MouseEvent) => {
        if (clickTargetRef.current === null) {
            return;
        }

        if (clickedOutsideDOMElements(e, clickTargetRef.current)) {
            // setSearching(false);
            usePlanningAppStore.setState({
                isSearching: false,
            });
        }
    });

    useEffect(() => {
        const controller = new AbortController();
        const options = { signal: controller.signal };
        document.addEventListener("click", handleClicksOutsideComponent, options);

        return () => controller.abort();
    }, []);

    return (
        <Command ref={clickTargetRef} shouldFilter={false}>
            <CommandInput
                placeholder="Search nodes..."
                value={keyword}
                autoFocus={true}
                onFocus={() => performSearch(keyword)}
                onValueChange={(keyword) => {
                    // I want it to render all CommandItem even before i start typing
                    setKeyword(keyword);
                    performSearch(keyword);
                }}
            />

            <CommandList>
                <CommandEmpty>No results found.</CommandEmpty>

                {matchingNodes.map((node) => (
                    <CommandItem key={node.id} value={node.id} onSelect={handleSelectSearchResult}>
                        {node.data.label}
                    </CommandItem>
                ))}
            </CommandList>
        </Command>
    );
}
