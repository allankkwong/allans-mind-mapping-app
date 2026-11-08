import { ReactFlowProvider } from "@xyflow/react";
import { Toaster } from "@/components/ui/toast";
import { useQuery } from "@tanstack/react-query";

import { LeftSidebarProvider } from "./LeftSidebarProvider.tsx";
import { Flow } from "./Flow.tsx";
import { type Graph } from "@/types/schema.ts";

async function fetchAllGraphTitles(): Promise<Graph[]> {
    // TODO: add error handling
    return await window.electronAPI.getAllGraphTitles();
}

export function AppContainer() {
    const { isPending, isError, data, error } = useQuery({
        queryFn: fetchAllGraphTitles,
        queryKey: ["graphTitles"],
    });

    if (isPending) {
        return <span>Loading graph titles...</span>;
    }

    if (isError) {
        return <span>Error: {error.message}</span>;
    }

    return (
        <div className="flex">
            <div className="flex-none">
                <LeftSidebarProvider graphs={data} />
            </div>
            <div className="flex-1">
                <ReactFlowProvider>
                    <Flow />
                    <Toaster />
                </ReactFlowProvider>
            </div>
        </div>
    );
}
