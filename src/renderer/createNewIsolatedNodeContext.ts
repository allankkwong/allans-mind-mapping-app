import { createContext, RefObject, useContext } from "react";

type CreateNewIsolatedNodeContextValue = {
    isCreatedByMouseClickRef: RefObject<boolean | null>;
    selectedNodesIdRef: RefObject<Set<string> | null>;
    addNodeButtonRef: RefObject<HTMLButtonElement | null>;
};

export const CreateNewIsolatedNodeContext = createContext<CreateNewIsolatedNodeContextValue | null>(null);

export function useCreateNewIsolatedNodeContext(): CreateNewIsolatedNodeContextValue {
    const value = useContext(CreateNewIsolatedNodeContext);

    if (value === null) {
        throw new Error("useCreateNewIsolatedNodeContext must be used with a CreateNewIsolatedNodeContext");
    }

    return value;
}
