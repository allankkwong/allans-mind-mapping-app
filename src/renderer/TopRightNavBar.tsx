import { Search } from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import { useShallow } from "zustand/react/shallow";

import { usePlanningAppStore, type PlanningAppState } from "./store/planningAppStore.ts";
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

    function handleButtonClick(): void {
        usePlanningAppStore.setState({
            isSearching: true,
            isCtrlK: false,
        });
    }

    return (
        <nav className="fixed top-5 right-5 flex justify-between gap-4">
            <div>
                {isSearching ? (
                    <SearchBar />
                ) : (
                    <Button variant="outline" onClick={handleButtonClick}>
                        <Search />
                        Ctrl + F / K
                    </Button>
                )}
            </div>
            <SettingsDrawer />
        </nav>
    );
}
