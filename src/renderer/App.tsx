import "@/renderer/styles/App.css";
import { ThemeProvider } from "@/components/theme-provider.tsx";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HotkeysProvider } from "react-hotkeys-hook";
import { useShallow } from "zustand/react/shallow";
import { TooltipProvider } from "@/components/ui/tooltip";

import { AppContainer } from "./AppContainer.tsx";
import { Scope } from "@/types/scope.ts";
import { usePlanningAppStore, type PlanningAppState } from "./store/planningAppStore.ts";
import { getColorMode } from "./utils/getColorMode.ts";

function selector(state: PlanningAppState) {
    return {
        settings: state.settings,
    };
}

const queryClient: QueryClient = new QueryClient();

export function App() {
    const { settings } = usePlanningAppStore(useShallow(selector));

    return (
        // Provide the client to your App
        <TooltipProvider>
            <HotkeysProvider initiallyActiveScopes={[Scope.Graph]}>
                <QueryClientProvider client={queryClient}>
                    <ThemeProvider defaultTheme={getColorMode(settings.isDarkMode)} storageKey="vite-ui-theme">
                        <AppContainer />
                    </ThemeProvider>
                </QueryClientProvider>
            </HotkeysProvider>
        </TooltipProvider>
    );
}
