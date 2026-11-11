import { createContext, useContext } from "react";
import { UseMutateAsyncFunction } from "@tanstack/react-query";

import { SavedDataPayload } from "@/types/savedDataPayload";

export const SaveDataContext = createContext<UseMutateAsyncFunction<void, Error, SavedDataPayload, unknown> | null>(
    null,
);

export function useSaveDataContext(): UseMutateAsyncFunction<void, Error, SavedDataPayload, unknown> {
    const mutateAsync = useContext(SaveDataContext);

    if (mutateAsync === null) {
        throw new Error("useSaveDataContext must be used with a SaveDataContext");
    }

    return mutateAsync;
}
