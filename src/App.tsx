import "./App.css";
import { Flow } from "./Flow.tsx";
import { ThemeProvider } from "@/components/theme-provider";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactFlowProvider } from "@xyflow/react";

const queryClient: QueryClient = new QueryClient();

export function App() {
    return (
        // Provide the client to your App
        <QueryClientProvider client={queryClient}>
            <ThemeProvider defaultTheme="dark" storageKey="vite-ui-theme">
                <ReactFlowProvider>
                    <Flow />
                </ReactFlowProvider>
            </ThemeProvider>
        </QueryClientProvider>
    );
}
