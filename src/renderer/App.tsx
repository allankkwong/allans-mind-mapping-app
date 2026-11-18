import "@/renderer/styles/App.css";
import { ThemeProvider } from "@/components/theme-provider.tsx";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HotkeysProvider } from "react-hotkeys-hook";

import { AppContainer } from "./AppContainer.tsx";
import { Scope } from "@/types/scope.ts";

const queryClient: QueryClient = new QueryClient();

export function App() {
    return (
        // Provide the client to your App
        <HotkeysProvider initiallyActiveScopes={[Scope.Graph]}>
            <QueryClientProvider client={queryClient}>
                <ThemeProvider defaultTheme="dark" storageKey="vite-ui-theme">
                    <AppContainer />
                </ThemeProvider>
            </QueryClientProvider>
        </HotkeysProvider>
    );
}
