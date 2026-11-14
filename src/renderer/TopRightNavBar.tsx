import { useState } from "react";
import { Search } from "lucide-react";

import { Button } from "@/components/ui/button.tsx";
import { SettingsDrawer } from "./SettingsDrawer.tsx";
import { SearchBar } from "./SearchBar.tsx";

export function TopRightNavBar() {
    const [isSearching, setSearching] = useState<boolean>(false);
    return (
        <nav className="fixed top-5 right-5 flex items-center justify-between gap-4">
            <div>
                {isSearching ? (
                    <SearchBar setSearching={setSearching} />
                ) : (
                    <Button variant="outline" onClick={() => setSearching(true)}>
                        <Search />
                        Ctrl K
                    </Button>
                )}
            </div>
            <SettingsDrawer />
        </nav>
    );
}
