import { useRef } from "react";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { useShallow } from "zustand/react/shallow";

import { LeftSidebar } from "./LeftSidebar";
import { usePlanningAppStore, type PlanningAppState } from "@/renderer/store/store.ts";

function selector(state: PlanningAppState) {
    return {
        isLeftSidebarOpen: state.isLeftSidebarOpen,
    };
}

export function LeftSidebarProvider() {
    const sidebarTriggerButtonRef = useRef<HTMLButtonElement>(null);
    const { isLeftSidebarOpen } = usePlanningAppStore(useShallow(selector));

    function handleSidebarOpen(open: boolean): void {
        usePlanningAppStore.setState({
            isLeftSidebarOpen: open,
        });
    }

    return (
        <div className="dark">
            <SidebarProvider
                open={isLeftSidebarOpen}
                onOpenChange={handleSidebarOpen}
                defaultOpen={false}
                style={
                    {
                        "--sidebar-width": "20rem",
                        "--sidebar-width-mobile": "20rem",
                    } as React.CSSProperties
                }
            >
                <LeftSidebar sidebarTriggerButtonRef={sidebarTriggerButtonRef} handleSidebarOpen={handleSidebarOpen} />
                <SidebarTrigger ref={sidebarTriggerButtonRef} className="text-white" />
            </SidebarProvider>
        </div>
    );
}
