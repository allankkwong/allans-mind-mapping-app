import {
    BookOpen,
    Bot,
    ChevronDown,
    ChevronRight,
    ChevronsUpDown,
    GalleryVerticalEnd,
    Plus,
    Settings2,
    SquareTerminal,
} from "lucide-react";

import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupLabel,
    SidebarGroupAction,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarMenuSub,
    SidebarMenuSubButton,
    SidebarMenuSubItem,
} from "@/components/ui/sidebar";

import { type Graph } from "@/types/schema.ts";

export function LeftSidebar({ graphs }: { graphs: Graph[] }) {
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
                    <SidebarGroupAction onClick={}>
                        <Plus /> <span className="sr-only">Add Project</span>
                    </SidebarGroupAction>
                    <SidebarMenu>
                        {graphs.map((graph) => {
                            return (
                                <SidebarMenuItem key={graph.id}>
                                    <SidebarMenuButton tooltip="Models" render={<a href="#models" />}>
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
