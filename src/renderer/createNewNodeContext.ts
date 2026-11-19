import { XYPosition } from "@xyflow/react";
import { createContext, RefObject, useContext } from "react";

type CreateNewNodeContextValue = {
    connectingNodeIdRef: RefObject<string | null>;
    isFromTargetHandleRef: RefObject<boolean | null>;
    connectingToNodePositionRef: RefObject<XYPosition | null>;
    isCreatedByMouseClickRef: RefObject<boolean | null>;
    isIsolatedNodeRef: RefObject<boolean | null>;
    selectedNodesIdRef: RefObject<Set<string> | null>;
};

export const CreateNewNodeContext = createContext<CreateNewNodeContextValue | null>(null);

export function useCreateNewNodeContext(): CreateNewNodeContextValue {
    const value = useContext(CreateNewNodeContext);

    if (value === null) {
        throw new Error("useCreateNewNodeContext must be used with a CreateNewNodeContext");
    }

    return value;
}
