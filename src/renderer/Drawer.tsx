import * as React from "react";

import { useIsMobile } from "@/hooks/use-mobile";
import { Button } from "@/components/ui/button";
import {
    Drawer,
    DrawerClose,
    DrawerContent,
    DrawerDescription,
    DrawerFooter,
    DrawerHeader,
    DrawerTitle,
    DrawerTrigger,
} from "@/components/ui/drawer";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

export function DrawerDemo() {
    const [open, setOpen] = React.useState(false);
    const isMobile = useIsMobile();

    function handleConfirm() {
        setOpen(false);
        // TODO:
        // 1. save settings to local state
        // 2. save settings to database
    }

    return (
        <Drawer
            open={open}
            onOpenChange={setOpen}
            showSwipeHandle={isMobile}
            swipeDirection={isMobile ? "down" : "right"}
        >
            <DrawerTrigger render={<Button variant="secondary">Open Drawer</Button>} />
            <DrawerContent>
                <DrawerHeader>
                    <DrawerTitle>Settings</DrawerTitle>
                    {/* <DrawerDescription>We&apos;ll prepare your order as soon as possible.</DrawerDescription> */}
                </DrawerHeader>
                <div className="flex-1 scroll-fade overflow-y-auto p-4">
                    <div className="flex items-center space-x-2">
                        <Switch id="apply-colouring" />
                        <Label htmlFor="apply-colouring">Apply colouring</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                        <Switch id="auto-reposition" />
                        <Label htmlFor="auto-reposition">Automatically reposition nodes after each action</Label>
                    </div>
                </div>
                <DrawerFooter>
                    <Button onClick={handleConfirm} className="h-[34px]">
                        Confirm Delivery Time
                    </Button>
                    <DrawerClose render={<Button variant="outline">Cancel</Button>} />
                </DrawerFooter>
            </DrawerContent>
        </Drawer>
    );
}
