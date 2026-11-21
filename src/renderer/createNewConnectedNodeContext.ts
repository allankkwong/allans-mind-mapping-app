import { XYPosition } from "@xyflow/react";
import { createContext, RefObject, useContext } from "react";

type CreateNewConnectedNodeContextValue = {
    connectingNodeIdRef: RefObject<string | null>;
    isFromTargetHandleRef: RefObject<boolean | null>;
    connectingToNodePositionRef: RefObject<XYPosition | null>;
    isCreatedByMouseClickRef: RefObject<boolean | null>;
};

export const CreateNewConnectedNodeContext = createContext<CreateNewConnectedNodeContextValue | null>(null);

export function useCreateNewConnectedNodeContext(): CreateNewConnectedNodeContextValue {
    const value = useContext(CreateNewConnectedNodeContext);

    if (value === null) {
        throw new Error("useCreateNewConnectedNodeContext must be used with a CreateNewConnectedNodeContext");
    }

    return value;
}
