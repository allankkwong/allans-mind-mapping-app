import { type ColorMode } from "@xyflow/react";

export function getColorMode(isDarkMode: boolean): ColorMode {
    if (isDarkMode) {
        return "dark";
    } else {
        return "light";
    }
}
