import { Button } from "@/components/ui/button.tsx";
import { Settings } from "lucide-react";
export function SettingsButton() {
    return (
        <Button variant="outline" size="icon-lg">
            <Settings />
        </Button>
        // <button className="xy-theme__button">
        //     <Settings />
        // </button>
    );
}
