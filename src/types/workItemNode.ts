import { Node, type XYPosition } from "@xyflow/react";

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

export type WorkItemNode = Node<WorkItemNodeData>;

/**
 * Creates a new WorkItemNode object.
 * @param id node.id
 * @param data node.data
 * @param position defaults to { x: 0, y: 0 }.
 * @param type defaults to "default".
 * @returns
 */
export function createWorkItemNode(
    id: string,
    data: WorkItemNodeData,
    position: XYPosition = { x: 0, y: 0 },
    type: string = "default",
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
