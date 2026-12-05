import { useSidebar } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button.tsx";
import { PanelLeftIcon } from "lucide-react";
import { Kbd } from "@/components/ui/kbd";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { modifierKey } from "./utils/modifierKey";

type CustomSidebarTriggerProps = {
    ref: React.RefObject<HTMLButtonElement | null>;
};

export function CustomSidebarTrigger({ ref }: CustomSidebarTriggerProps) {
    const { toggleSidebar } = useSidebar();

    return (
        <Tooltip>
            <TooltipTrigger
                render={
                    <Button
                        ref={ref}
                        data-sidebar="trigger"
                        data-slot="sidebar-trigger"
                        variant="ghost"
                        size="icon-sm"
                        onClick={toggleSidebar}
                    >
                        <PanelLeftIcon />
                    </Button>
                }
            />
            <TooltipContent side="right">
                Toggle Sidebar <Kbd>{modifierKey} + B</Kbd>
            </TooltipContent>
        </Tooltip>
    );
}
