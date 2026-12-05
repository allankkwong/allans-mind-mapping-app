import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { CircleQuestionMark } from "lucide-react";
import { Kbd } from "@/components/ui/kbd";
import { useShallow } from "zustand/react/shallow";
import { useHotkeys } from "react-hotkeys-hook";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";

import { usePlanningAppStore, type PlanningAppState } from "@/renderer/store/planningAppStore.ts";
import { Key } from "@/types/key";
import { Scope } from "@/types/scope";
import { modifierKey } from "./utils/modifierKey";

function selector(state: PlanningAppState) {
    return {
        isHelpDrawerOpen: state.isHelpDrawerOpen,
    };
}

export function HelpDialog() {
    const { isHelpDrawerOpen } = usePlanningAppStore(useShallow(selector));

    function handleOpenChange(open: boolean) {
        usePlanningAppStore.setState({ isHelpDrawerOpen: open });
    }

    useHotkeys(Key.F1, () => handleOpenChange(!isHelpDrawerOpen));

    useHotkeys(Key.Enter, () => handleOpenChange(false), { scopes: Scope.HelpDialog });

    return (
        <Dialog open={isHelpDrawerOpen} onOpenChange={handleOpenChange}>
            <DialogTrigger
                render={
                    <Tooltip>
                        <TooltipTrigger
                            render={
                                <Button variant="outline" size="icon-lg" onClick={() => handleOpenChange(true)}>
                                    <CircleQuestionMark />
                                </Button>
                            }
                        />
                        <TooltipContent side="bottom">
                            Open Help Page <Kbd>F1</Kbd>
                        </TooltipContent>
                    </Tooltip>
                }
            />
            <DialogContent className="max-h-[calc(100dvh-2rem)] w-max max-w-[calc(100vw-2rem)] overflow-y-auto sm:max-w-[calc(100vw-2rem)]">
                <DialogHeader>
                    <DialogTitle>Keyboard shortcuts</DialogTitle>
                </DialogHeader>
                <Tabs defaultValue="works-anywhere" orientation="vertical">
                    <TabsList>
                        <TabsTrigger value="works-anywhere">Works on Any Page</TabsTrigger>
                        <TabsTrigger value="graph">Graph</TabsTrigger>
                        <TabsTrigger value="left-sidebar">Left Sidebar</TabsTrigger>
                    </TabsList>
                    <TabsContent value="works-anywhere">
                        <Table>
                            <TableCaption className="mt-0 mb-4 caption-top text-base">
                                Keyboard shortcuts that works anywhere in the app
                            </TableCaption>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-25">Keyboard Shortcut</TableHead>
                                    <TableHead>What It Does</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                <TableRow>
                                    <TableCell>
                                        <Kbd>{modifierKey} + B</Kbd>
                                    </TableCell>
                                    <TableCell>Opens or closes the left sidebar</TableCell>
                                </TableRow>
                                <TableRow>
                                    <TableCell>
                                        <Kbd>{modifierKey} + Comma</Kbd>
                                    </TableCell>
                                    <TableCell>Opens or closes Settings Drawer</TableCell>
                                </TableRow>
                                <TableRow>
                                    <TableCell>
                                        <Kbd>{modifierKey} + K</Kbd>
                                    </TableCell>
                                    <TableCell>Global search (searchs for mind map items across all graphs)</TableCell>
                                </TableRow>
                                <TableRow>
                                    <TableCell>
                                        <Kbd>{modifierKey} + N</Kbd>
                                    </TableCell>
                                    <TableCell>Creates a new graph</TableCell>
                                </TableRow>
                                <TableRow>
                                    <TableCell>
                                        <Kbd>{modifierKey} + Shift + S</Kbd>
                                    </TableCell>
                                    <TableCell>Saves changes made to all graphs and/or settings</TableCell>
                                </TableRow>
                                <TableRow>
                                    <TableCell>
                                        <Kbd>F1</Kbd>
                                    </TableCell>
                                    <TableCell>Opens or closes Help Page</TableCell>
                                </TableRow>
                            </TableBody>
                        </Table>
                    </TabsContent>
                    <TabsContent value="graph">
                        <Table>
                            <TableCaption className="mt-0 mb-4 caption-top text-base">
                                Keyboard shortcuts available only when graph is open
                            </TableCaption>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-25">Keyboard Shortcut</TableHead>
                                    <TableHead>What It Does</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                <TableRow>
                                    <TableCell>
                                        <Kbd>ArrowUp</Kbd>
                                        <br />
                                        <Kbd>ArrowDown</Kbd>
                                        <br />
                                        <Kbd>ArrowLeft</Kbd>
                                        <br />
                                        <Kbd>ArrowRight</Kbd>
                                        <br />
                                        <Kbd>ArrowUp + ArrowLeft</Kbd>
                                        <br />
                                        <Kbd>ArrowUp + ArrowRight</Kbd>
                                        <br />
                                        <Kbd>ArrowDown + ArrowLeft</Kbd>
                                        <br />
                                        <Kbd>ArrowDown + ArrowRight</Kbd>
                                    </TableCell>
                                    <TableCell>
                                        Navigates through the graph's nodes (only works when exactly one node is
                                        selected)
                                    </TableCell>
                                </TableRow>
                                <TableRow>
                                    <TableCell>
                                        <Kbd>{modifierKey} + ArrowUp</Kbd>
                                    </TableCell>
                                    <TableCell>
                                        Creates a new parent node (only works when exactly one node is selected)
                                    </TableCell>
                                </TableRow>
                                <TableRow>
                                    <TableCell>
                                        <Kbd>{modifierKey} + ArrowDown</Kbd>
                                    </TableCell>
                                    <TableCell>
                                        Creates a new child node (only works when exactly one node is selected)
                                    </TableCell>
                                </TableRow>
                                <TableRow>
                                    <TableCell>
                                        <Kbd>{modifierKey} + F</Kbd>
                                    </TableCell>
                                    <TableCell>
                                        Local search (searchs for mind map items on the current graph only)
                                    </TableCell>
                                </TableRow>
                                <TableRow>
                                    <TableCell>
                                        <Kbd>{modifierKey} + I</Kbd>
                                    </TableCell>
                                    <TableCell>
                                        Creates a new isolated node (i.e.: no any parents or children)
                                    </TableCell>
                                </TableRow>
                                <TableRow>
                                    <TableCell>
                                        <Kbd>{modifierKey} + S</Kbd>
                                    </TableCell>
                                    <TableCell>Saves changes made to the current graph and/or settings</TableCell>
                                </TableRow>
                                <TableRow>
                                    <TableCell>
                                        <Kbd>{modifierKey} + Y</Kbd>
                                        <br />
                                        <Kbd>{modifierKey} + Shift + Z</Kbd>
                                    </TableCell>
                                    <TableCell>Redo</TableCell>
                                </TableRow>
                                <TableRow>
                                    <TableCell>
                                        <Kbd>{modifierKey} + Z</Kbd>
                                    </TableCell>
                                    <TableCell>Undo</TableCell>
                                </TableRow>
                                <TableRow>
                                    <TableCell>
                                        <Kbd>Delete</Kbd>
                                    </TableCell>
                                    <TableCell>
                                        Deletes all selected nodes (only works when exactly one or more nodes are
                                        selected)
                                    </TableCell>
                                </TableRow>
                                <TableRow>
                                    <TableCell>
                                        <Kbd>Enter</Kbd>
                                    </TableCell>
                                    <TableCell>
                                        Edits the currently selected node (only works when exactly one node is selected)
                                    </TableCell>
                                </TableRow>
                                <TableRow>
                                    <TableCell>
                                        <Kbd>F5</Kbd>
                                    </TableCell>
                                    <TableCell>Repositions nodes and edges according to layout algorithm</TableCell>
                                </TableRow>
                            </TableBody>
                        </Table>
                    </TabsContent>
                    <TabsContent value="left-sidebar">
                        <Table>
                            <TableCaption className="mt-0 mb-4 caption-top text-base">
                                Keyboard shortcuts available only when Left Sidebar is open
                            </TableCaption>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-25">Keyboard Shortcut</TableHead>
                                    <TableHead>What It Does</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                <TableRow>
                                    <TableCell>
                                        <Kbd>Delete</Kbd>
                                    </TableCell>
                                    <TableCell>Deletes the currently selected graph</TableCell>
                                </TableRow>
                                <TableRow>
                                    <TableCell>
                                        <Kbd>Enter</Kbd>
                                    </TableCell>
                                    <TableCell>Opens the currently selected graph</TableCell>
                                </TableRow>
                                <TableRow>
                                    <TableCell>
                                        <Kbd>F2</Kbd>
                                    </TableCell>
                                    <TableCell>Renames the currently selected graph</TableCell>
                                </TableRow>
                            </TableBody>
                        </Table>
                    </TabsContent>
                </Tabs>
                <DialogFooter>
                    <DialogClose render={<Button className="h-8.5 w-32">OK</Button>} />
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
