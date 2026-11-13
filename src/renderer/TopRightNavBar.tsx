import { Search } from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import { SettingsDrawer } from "./SettingsDrawer.tsx";

export function TopRightNavBar() {
    return (
        <nav className="fixed top-5 right-5 flex items-center justify-between gap-4">
            <Button variant="outline">
                <Search />
                Ctrl K
            </Button>
            <SettingsDrawer />
        </nav>
    );
}
