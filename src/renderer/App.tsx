import "@/renderer/styles/App.css";
import { Flow } from "./Flow.tsx";
import { ThemeProvider } from "@/components/theme-provider.tsx";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactFlowProvider } from "@xyflow/react";
import { Toaster } from "@/components/ui/toast";
import { LeftSidebarProvider } from "./LeftSidebarProvider.tsx";

const queryClient: QueryClient = new QueryClient();

export function App() {
    return (
        // Provide the client to your App
        <QueryClientProvider client={queryClient}>
            <ThemeProvider defaultTheme="dark" storageKey="vite-ui-theme">
                <LeftSidebarProvider />
                <ReactFlowProvider>
                    <Flow />
                    <Toaster />
                </ReactFlowProvider>
            </ThemeProvider>
        </QueryClientProvider>
    );
}
