import { LeftSidebar } from "./LeftSidebar";
import { type Graph } from "@/types/schema.ts";

import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";

export function LeftSidebarProvider({ graphs }: { graphs: Graph[] }) {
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
                <LeftSidebar graphs={graphs} />
                <SidebarTrigger className="text-white" />
                {/* <SidebarInset className="min-h-screen bg-[#0b0b0b]">
                    <header className="flex h-14 items-center px-4">
                        <SidebarTrigger className="text-white" />
                    </header>

                    <main className="flex-1" />
                </SidebarInset> */}
            </SidebarProvider>
        </div>
    );
}
