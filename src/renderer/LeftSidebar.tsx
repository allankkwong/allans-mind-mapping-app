import * as React from "react";
import {
    BookOpen,
    Bot,
    ChevronDown,
    ChevronRight,
    ChevronsUpDown,
    GalleryVerticalEnd,
    Settings2,
    SquareTerminal,
} from "lucide-react";

import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarMenuSub,
    SidebarMenuSubButton,
    SidebarMenuSubItem,
} from "@/components/ui/sidebar";

export function LeftSidebar() {
    const [playgroundOpen, setPlaygroundOpen] = React.useState(true);

    return (
        <Sidebar collapsible="icon" className="border-r">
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
                    <SidebarGroupLabel>Platform</SidebarGroupLabel>

                    <SidebarMenu>
                        {/* Playground */}
                        <SidebarMenuItem>
                            <SidebarMenuButton tooltip="Playground" onClick={() => setPlaygroundOpen(!playgroundOpen)}>
                                <SquareTerminal />
                                <span>Playground</span>

                                {playgroundOpen ? (
                                    <ChevronDown className="ml-auto size-4" />
                                ) : (
                                    <ChevronRight className="ml-auto size-4" />
                                )}
                            </SidebarMenuButton>

                            {playgroundOpen && (
                                <SidebarMenuSub>
                                    <SidebarMenuSubItem>
                                        <SidebarMenuSubButton render={<a href="#history" />}>
                                            <span>History</span>
                                        </SidebarMenuSubButton>
                                    </SidebarMenuSubItem>

                                    <SidebarMenuSubItem>
                                        <SidebarMenuSubButton render={<a href="#starred" />}>
                                            <span>Starred</span>
                                        </SidebarMenuSubButton>
                                    </SidebarMenuSubItem>

                                    <SidebarMenuSubItem>
                                        <SidebarMenuSubButton render={<a href="#playground-settings" />}>
                                            <span>Settings</span>
                                        </SidebarMenuSubButton>
                                    </SidebarMenuSubItem>
                                </SidebarMenuSub>
                            )}
                        </SidebarMenuItem>

                        {/* Models */}
                        <SidebarMenuItem>
                            <SidebarMenuButton tooltip="Models" render={<a href="#models" />}>
                                <Bot />
                                <span>Models</span>
                                <ChevronRight className="ml-auto size-4" />
                            </SidebarMenuButton>
                        </SidebarMenuItem>

                        {/* Documentation */}
                        <SidebarMenuItem>
                            <SidebarMenuButton tooltip="Documentation" render={<a href="#documentation" />}>
                                <BookOpen />
                                <span>Documentation</span>
                                <ChevronRight className="ml-auto size-4" />
                            </SidebarMenuButton>
                        </SidebarMenuItem>

                        {/* Settings */}
                        <SidebarMenuItem>
                            <SidebarMenuButton tooltip="Settings" render={<a href="#settings" />}>
                                <Settings2 />
                                <span>Settings</span>
                                <ChevronRight className="ml-auto size-4" />
                            </SidebarMenuButton>
                        </SidebarMenuItem>
                    </SidebarMenu>
                </SidebarGroup>
            </SidebarContent>

            {/* User profile footer */}
            <SidebarFooter>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" tooltip="shadcn" className="h-12">
                            <div className="flex aspect-square size-10 items-center justify-center rounded-full bg-gradient-to-br from-pink-400 via-purple-500 to-blue-500 text-sm font-bold text-white">
                                S
                            </div>

                            <div className="grid flex-1 text-left text-sm leading-tight">
                                <span className="truncate font-semibold">shadcn</span>
                                <span className="truncate text-xs">m@example.com</span>
                            </div>

                            <ChevronsUpDown className="ml-auto size-4" />
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarFooter>
        </Sidebar>
    );
}
