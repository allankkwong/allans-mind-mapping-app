import { useState } from "react";
import { Search } from "lucide-react";

import { Button } from "@/components/ui/button.tsx";
import { SettingsDrawer } from "./SettingsDrawer.tsx";
import { SearchBar } from "./SearchBar.tsx";

type TopRightNavBarProps = {
    isSearching: boolean;
    setSearching: (value: React.SetStateAction<boolean>) => void;
};

export function TopRightNavBar({ isSearching, setSearching }: TopRightNavBarProps) {
    return (
        <nav className="fixed top-5 right-5 flex justify-between gap-4">
            <div>
                {isSearching ? (
                    <SearchBar setSearching={setSearching} />
                ) : (
                    <Button variant="outline" onClick={() => setSearching(true)}>
                        <Search />
                        Ctrl + F
                    </Button>
                )}
            </div>
            <SettingsDrawer />
        </nav>
    );
}
