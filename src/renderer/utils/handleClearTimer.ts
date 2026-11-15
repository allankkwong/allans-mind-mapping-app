import { Key } from "@/types/key";

export function handleClearTimer(timerIdRef: React.RefObject<NodeJS.Timeout | null>, key1: Key, key2: Key): void {
    if (timerIdRef.current === null) {
        throw new Error(
            `ERROR in handleArrowKeyDown() in Flow.tsx: timeoutRef.current should not be null when pressedArrowKeys has ${key1} and ${key2}.`,
        );
    }
    clearTimeout(timerIdRef.current);
    timerIdRef.current = null;
}
