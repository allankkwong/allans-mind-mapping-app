import { useEffect } from "react";
import { ReactFlowProvider } from "@xyflow/react";
import { Toaster } from "@/components/ui/toast";
import { useQuery } from "@tanstack/react-query";

import { Flow } from "./Flow.tsx";
import { usePlanningAppStore } from "./store/planningAppStore.ts";
import type { GetDataReturnType } from "@/types/getDataReturnType.ts";
import { useSearchBarContext } from "./store/searchBarContext.ts";

async function fetchGraphData(graphId: string): Promise<GetDataReturnType> {
    // TODO: add error handling
    const graphDataInStore = usePlanningAppStore.getState().graphCache.get(graphId);
    if (graphDataInStore === undefined) {
        return await window.electronAPI.getGraphData(graphId);
    } else {
        return {
            nodes: graphDataInStore.nodes,
            edges: graphDataInStore.edges,
        };
    }
}

type FlowContainerProps = {
    graphId: string;
};

export function FlowContainer({ graphId }: FlowContainerProps) {
    const nodeIdToSelectRef = useSearchBarContext();

    // --------------------------------------------------------------------------------------------------
    // Fetch data from database if not already in cache
    const {
        isPending,
        isError,
        data: graphData,
        error,
    } = useQuery({
        queryFn: () => fetchGraphData(graphId),
        queryKey: [graphId],
    });
    useEffect(() => {
        if (graphData === undefined) {
            return;
        }
        if (nodeIdToSelectRef.current === null) {
            usePlanningAppStore.getState().initializeGraphData(graphData.nodes, graphData.edges);
        } else {
            console.log("nodeIdToSelectRef.current:", nodeIdToSelectRef.current);
            const newNodes = graphData.nodes.map((node) => {
                return {
                    ...node,
                    selected: node.id === nodeIdToSelectRef.current,
                };
            });
            usePlanningAppStore.getState().initializeGraphData(newNodes, graphData.edges);
        }
    }, [graphId, graphData, nodeIdToSelectRef]);

    if (isPending) {
        return <span>Loading...</span>;
    }

    if (isError) {
        return <span>Error: {error.message}</span>;
    }

    return (
        <ReactFlowProvider>
            <Flow graphId={graphId} />
            <Toaster />
        </ReactFlowProvider>
    );
}
