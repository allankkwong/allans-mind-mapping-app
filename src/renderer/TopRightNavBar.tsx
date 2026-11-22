import { Search } from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import { useShallow } from "zustand/react/shallow";

import { usePlanningAppStore, type PlanningAppState } from "./store/store.ts";
import { SettingsDrawer } from "./SettingsDrawer.tsx";
import { SearchBar } from "./SearchBar.tsx";

function selector(state: PlanningAppState) {
    return {
        isSearching: state.isSearching,
    };
}

// TODO: Should we allow user to focus to Button then hit Enter to open Search Bar? This will bring us the same problem with SettingsDrawer
export function TopRightNavBar() {
    const { isSearching } = usePlanningAppStore(useShallow(selector));

    return (
        <nav className="fixed top-5 right-5 flex justify-between gap-4">
            <div>
                {isSearching ? (
                    <SearchBar />
                ) : (
                    <Button variant="outline" onClick={() => usePlanningAppStore.setState({ isSearching: true })}>
                        <Search />
                        Ctrl + F
                    </Button>
                )}
            </div>
            <SettingsDrawer />
        </nav>
    );
}
