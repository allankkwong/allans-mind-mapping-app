import { ReactFlowProvider } from "@xyflow/react";
import { Toaster } from "@/components/ui/toast";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";

import { Flow } from "./Flow.tsx";
import { usePlanningAppStore, type PlanningAppState } from "./store/store.ts";
import type { WorkItemNode } from "@/types/workItemNode.ts";
import { configureGraphElements, setNodesBackgroundColor } from "@/renderer/utils/configureGraphElements.ts";
import { getActiveGraphFromStore } from "@/renderer/store/getActiveGraphFromStore.ts";
import type { GetDataReturnType } from "@/types/getDataReturnType.ts";

async function fetchGraphData(graphId: string): Promise<GetDataReturnType> {
    // TODO: add error handling
    // return await window.electronAPI.getData(
    //     uuidv7({
    //         msecs: 0,
    //         random: new Uint8Array(16).fill(0),
    //         seq: 0,
    //     }),
    // );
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
        queryKey: ["graphData"],
    });
    useEffect(() => {
        if (!graphData) {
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

        state.setGraphsInStore({
            nodes: newNodes,
            edges: graphData.edges,
            undoStack: [],
            redoStack: [],
        });
    }, [graphData]);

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
