import { cn } from "cn";

type ContextMenuItemProps = {
    onClick: () => void;
    disabled: boolean;
    buttonText: string;
};

export function ContextMenuItem({ onClick, disabled, buttonText }: ContextMenuItemProps) {
    return (
        <button
            onClick={onClick}
            disabled={disabled}
            className={cn(
                "group/context-menu-item relative flex cursor-default items-center gap-1.5 rounded-md px-1.5 py-1 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground data-inset:pl-7 data-[variant=destructive]:text-destructive data-[variant=destructive]:focus:bg-destructive/10 data-[variant=destructive]:focus:text-destructive dark:data-[variant=destructive]:focus:bg-destructive/20 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 focus:*:[svg]:text-accent-foreground data-[variant=destructive]:*:[svg]:text-destructive",
            )}
        >
            {buttonText}
        </button>
    );
}
