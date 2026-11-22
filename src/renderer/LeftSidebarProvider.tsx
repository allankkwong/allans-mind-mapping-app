import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { useLayoutEffect, useRef, useState } from "react";

import { LeftSidebar } from "./LeftSidebar";
import { useHotkeysContext } from "react-hotkeys-hook";
import { Scope } from "@/types/scope";

export function LeftSidebarProvider() {
    const sidebarTriggerButtonRef = useRef<HTMLButtonElement>(null);

    const [isSidebarOpen, setSidebarOpen] = useState<boolean>(false);
    const { activeScopes, enableScope, disableScope } = useHotkeysContext();
    const activeScopesRef = useRef(activeScopes);

    useLayoutEffect(() => {
        activeScopesRef.current = activeScopes;
    }, [activeScopes]);

    function handleSidebarOpen(open: boolean): void {
        setSidebarOpen(open);
        if (open) {
            enableScope(Scope.LeftSidebar);
            disableScope(Scope.Graph);
        } else {
            disableScope(Scope.LeftSidebar);
            setTimeout(() => {
                if (activeScopesRef.current.length === 0) {
                    enableScope(Scope.Graph);
                }
            }, 0);
        }
    }

    return (
        <div className="dark">
            <SidebarProvider
                open={isSidebarOpen}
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
