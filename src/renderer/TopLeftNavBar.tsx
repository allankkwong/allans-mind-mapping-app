import { LeftSidebarProvider } from "./LeftSidebarProvider";

export function TopLeftNavBar() {
    return (
        <nav className="fixed top-5 left-5 z-10 flex justify-between gap-4">
            <LeftSidebarProvider />
        </nav>
    );
}
