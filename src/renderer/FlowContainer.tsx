import { ReactFlowProvider } from "@xyflow/react";
import { Toaster } from "@/components/ui/toast";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";

import { Flow } from "./Flow.tsx";
import { usePlanningAppStore } from "./store/store.ts";
import type { WorkItemNode } from "@/types/workItemNode.ts";
import { configureGraphElements, setNodesBackgroundColor } from "@/renderer/utils/configureGraphElements.ts";
import type { GetDataReturnType } from "@/types/getDataReturnType.ts";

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
        const state = usePlanningAppStore.getState();

        let newNodes: WorkItemNode[] = configureGraphElements(
            graphData.nodes,
            graphData.edges,
            state.settings.direction,
            true,
        );

        newNodes = setNodesBackgroundColor(newNodes, usePlanningAppStore.getState().settings.isApplyColor);
        console.log("newNodes:", newNodes);
        console.log({
            nodes: newNodes,
            edges: graphData.edges,
            undoStack: [],
            redoStack: [],
        });
        usePlanningAppStore.setState({
            nodes: newNodes,
            edges: graphData.edges,
            undoStack: [],
            redoStack: [],
        });
    }, [graphId, graphData]);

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
