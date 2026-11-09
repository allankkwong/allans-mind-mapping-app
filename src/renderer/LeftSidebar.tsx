import { ChevronsUpDown, GalleryVerticalEnd, Plus } from "lucide-react";
import {
    Sidebar,
    SidebarContent,
    SidebarGroup,
    SidebarGroupLabel,
    SidebarGroupAction,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from "@/components/ui/sidebar";
import { Input } from "@/components/ui/input";

import { usePlanningAppStore } from "./store/store.ts";

import { type Graph } from "@/types/schema.ts";
import { useEffect, useState } from "react";
import { GraphRenameInput } from "./GraphRenameInput.tsx";

export function LeftSidebar({ graphs }: { graphs: Graph[] }) {
    const [isNamingNewGraph, setNamingNewGraph] = useState<boolean>(false);
    // function handleClickAddGraphButton(): void {
    //     setNamingNewGraph(true)
    // }

    useEffect(() => {
        function handlePressEscapeKey(e: KeyboardEvent) {
            if (isNamingNewGraph && (e.key === "Escape" || e.key === "Esc")) {
                console.log("isNamingNewGraph:", isNamingNewGraph);
                setNamingNewGraph(false);
            }
        }

        const controller = new AbortController();
        window.addEventListener("keydown", handlePressEscapeKey, { signal: controller.signal });

        return () => controller.abort();
        // We put isNamingNewGraph inside the dependency array so that when isNamingNewGraph is updated and LeftSidebar re-rendered,
        // React re-registers the event listener with isNamingNewGraph set to the updated value
    }, [isNamingNewGraph]);

    function handleClickSwitchGraph(graphId: string): void {
        usePlanningAppStore.setState({ activeGraphId: graphId });
    }

    return (
        <Sidebar collapsible="offcanvas" className="border-r">
            {/* Workspace header */}
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" className="h-12" tooltip="Acme Inc">
                            <div className="flex aspect-square size-10 items-center justify-center rounded-xl bg-blue-600 text-white">
                                <GalleryVerticalEnd className="size-5" />
                            </div>

                            <div className="grid flex-1 text-left text-sm leading-tight">
                                <span className="truncate font-semibold">Acme Inc</span>
                                <span className="truncate text-xs">Enterprise</span>
                            </div>

                            <ChevronsUpDown className="ml-auto size-4" />
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            {/* Main navigation */}
            <SidebarContent>
                <SidebarGroup>
                    <SidebarGroupLabel>Mind Maps</SidebarGroupLabel>
                    <SidebarGroupAction onClick={() => setNamingNewGraph(true)}>
                        <Plus /> <span className="sr-only">Add Project</span>
                    </SidebarGroupAction>
                    <SidebarMenu>
                        {isNamingNewGraph && <GraphRenameInput graphs={graphs} />}
                        {graphs.map((graph) => {
                            return (
                                <SidebarMenuItem key={graph.id}>
                                    <SidebarMenuButton onClick={() => handleClickSwitchGraph(graph.id)}>
                                        <span>{graph.name}</span>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            );
                        })}
                    </SidebarMenu>
                </SidebarGroup>
            </SidebarContent>
        </Sidebar>
    );
}
