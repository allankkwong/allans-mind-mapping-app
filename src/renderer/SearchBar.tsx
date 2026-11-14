import { useEffect, useEffectEvent, useRef, useState } from "react";
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
    CommandSeparator,
    CommandShortcut,
} from "@/components/ui/command";

import { usePlanningAppStore } from "./store/store.ts";
import { WorkItemNode } from "@/types/workItemNode";
import { SearchStatus } from "@/types/searchStatus";
import { clickedOutsideDOMElements } from "@/renderer/utils/clickedOutsideDOMElements.ts";

type SearchBarProps = {
    setSearching: (value: React.SetStateAction<boolean>) => void;
};

export function SearchBar({ setSearching }: SearchBarProps) {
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

        // highlight matching nodes on screen (grey out other nodes)
        // usePlanningAppStore.setState({
        //     nodes: usePlanningAppStore.getState().nodes.map((node) => {
        //         if (node.data.label.includes(sanitizedKeyword)) {
        //             // TODO: also handle SearchStatus.HOVERED
        //             node.data.searchStatus = SearchStatus.MATCH;
        //         } else {
        //             node.data.searchStatus = SearchStatus.UNMATCH;
        //         }
        //     }),
        // });
    }
    function handleSelectSearchResult(nodeId: string): void {
        // that node gets "selected" state. All other nodes lose selected state
        // Quit searching mode:
        // remove menu which displays matching nodes on screen
        // - stop highlight matching nodes on screen (grey out other nodes)
        const nodes = usePlanningAppStore.getState().nodes;
        nodes.map((node) => {
            if (node.id === nodeId) {
                node.selected = true;
            } else {
                node.selected = false;
            }
        });
        usePlanningAppStore.setState({
            nodes: nodes,
        });
        setSearching(false);
    }

    const handlePressEscapeKey = useEffectEvent((e: KeyboardEvent) => {
        if (e.key === "Escape" || e.key === "Esc") {
            setSearching(false);
        }
    });
    const handleClicksOutsideComponent = useEffectEvent((e: MouseEvent) => {
        if (clickTargetRef.current === null) {
            return;
        }

        if (clickedOutsideDOMElements(e, clickTargetRef.current)) {
            setSearching(false);
        }
    });

    useEffect(() => {
        const controller = new AbortController();
        const options = { signal: controller.signal };
        window.addEventListener("keydown", handlePressEscapeKey, options);
        document.addEventListener("click", handleClicksOutsideComponent, options);

        return () => controller.abort();
    }, []);

    return (
        <Command ref={clickTargetRef} shouldFilter={false}>
            <CommandInput
                placeholder="Search nodes..."
                value={keyword}
                onValueChange={(keyword) => {
                    setKeyword(keyword);
                    performSearch(keyword);
                    // debounced(search);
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
        // <div>
        //     {/* <button onClick={debounced.cancel}>Cancel Debounce cycle</button> */}
        // </div>
    );
}
