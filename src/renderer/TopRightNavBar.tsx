import { Search } from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import { useShallow } from "zustand/react/shallow";
import { Kbd } from "@/components/ui/kbd";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

import { usePlanningAppStore, type PlanningAppState } from "./store/planningAppStore.ts";
import { SettingsDrawer } from "./SettingsDrawer.tsx";
import { SearchBar } from "./SearchBar.tsx";
import { HelpDialog } from "./HelpDialog.tsx";
import { modifierKey } from "./utils/modifierKey.ts";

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
                    <Tooltip>
                        <TooltipTrigger
                            render={
                                <Button variant="outline" onClick={handleButtonClick}>
                                    <Search />
                                </Button>
                            }
                        />
                        <TooltipContent side="bottom">
                            <ul>
                                <li>
                                    <Kbd>{modifierKey} + K</Kbd> for global search
                                </li>
                                <li>
                                    <Kbd>{modifierKey} + F</Kbd> for local search
                                </li>
                            </ul>
                        </TooltipContent>
                    </Tooltip>
                )}
            </div>
            <SettingsDrawer />
            <HelpDialog />
        </nav>
    );
}
