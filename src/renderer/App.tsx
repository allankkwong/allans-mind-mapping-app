import "@/renderer/styles/App.css";
import { ThemeProvider } from "@/components/theme-provider.tsx";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AppContainer } from "./AppContainer.tsx";

const queryClient: QueryClient = new QueryClient();

export function App() {
    return (
        // Provide the client to your App
        <QueryClientProvider client={queryClient}>
            <ThemeProvider defaultTheme="dark" storageKey="vite-ui-theme">
                <AppContainer />
            </ThemeProvider>
        </QueryClientProvider>
    );
}
