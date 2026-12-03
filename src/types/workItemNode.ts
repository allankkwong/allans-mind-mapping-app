import { Node, type XYPosition } from "@xyflow/react";
import { z } from "zod";

import { CurrentStatus } from "@/types/currentStatus.ts";
import { SearchStatus } from "@/types/searchStatus.ts";

export type WorkItemNodeData = {
    label: string;
    notes: string;
    currentStatus: CurrentStatus;
    searchStatus: SearchStatus;
    parents: WorkItemNode[];
    children: WorkItemNode[];
};

export const WorkItemNodeDataSchema = z.object({
    label: z.string().nonempty(),
    notes: z.string(),
    currentStatus: z.enum(CurrentStatus),
});

export const WorkItemNodeArraySchema = z.array(
    z.object({
        id: z.uuidv7(),
        data: WorkItemNodeDataSchema,
    }),
);
export type WorkItemNode = Node<WorkItemNodeData>;

export enum NodeType {
    default = "default",
    tempConnectedNode = "tempConnectedNode",
    tempIsolatedNode = "tempIsolatedNode",
}

/**
 * Creates a new WorkItemNode object.
 * @param id node.id
 * @param data node.data
 * @param position defaults to { x: 0, y: 0 }
 * @param type defaults to NodeType.default
 * @returns a new WorkItemNode object
 */
export function createWorkItemNode(
    id: string,
    data: WorkItemNodeData,
    position: XYPosition = { x: 0, y: 0 },
    type: NodeType = NodeType.default,
): WorkItemNode {
    return {
        id: id,
        data: data,
        position: position,
        type: type,
    };
}

export function createNewDataObj(label: string, notes: string, currentStatus: CurrentStatus): WorkItemNodeData {
    return {
        label: label,
        notes: notes,
        searchStatus: SearchStatus.NONE,
        currentStatus: currentStatus,
        parents: [],
        children: [],
    };
}
