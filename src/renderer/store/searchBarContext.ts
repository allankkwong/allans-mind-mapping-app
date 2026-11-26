import { createContext, RefObject, useContext } from "react";

export const SearchBarContext = createContext<RefObject<string | null> | null>(null);

export function useSearchBarContext(): RefObject<string | null> {
    const value = useContext(SearchBarContext);

    if (value === null) {
        throw new Error("useSearchBarContext must be used with a SearchBarContext");
    }

    return value;
}
