import { LeftSidebar } from "./LeftSidebar";

import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";

export function LeftSidebarProvider() {
    return (
        <div className="dark">
            <SidebarProvider
                defaultOpen={false}
                style={
                    {
                        "--sidebar-width": "20rem",
                        "--sidebar-width-mobile": "20rem",
                    } as React.CSSProperties
                }
            >
                <LeftSidebar />
                <SidebarTrigger className="text-white" />
            </SidebarProvider>
        </div>
    );
}
