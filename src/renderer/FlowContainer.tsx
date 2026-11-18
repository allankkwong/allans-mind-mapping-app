import { useEffect } from "react";
import { ReactFlowProvider } from "@xyflow/react";
import { Toaster } from "@/components/ui/toast";
import { useQuery } from "@tanstack/react-query";
import { HotkeysProvider } from "react-hotkeys-hook";

import { Flow } from "./Flow.tsx";
import { usePlanningAppStore } from "./store/store.ts";
import type { GetDataReturnType } from "@/types/getDataReturnType.ts";
import { Scope } from "@/types/scope.ts";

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

        usePlanningAppStore.getState().initializeGraphData(graphData.nodes, graphData.edges);
    }, [graphId, graphData]);

    if (isPending) {
        return <span>Loading...</span>;
    }

    if (isError) {
        return <span>Error: {error.message}</span>;
    }

    return (
        <HotkeysProvider initiallyActiveScopes={[Scope.Graph]}>
            <ReactFlowProvider>
                <Flow graphId={graphId} />
                <Toaster />
            </ReactFlowProvider>
        </HotkeysProvider>
    );
}
