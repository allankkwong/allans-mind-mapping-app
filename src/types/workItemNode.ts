import { Node, Position, XYPosition } from "@xyflow/react";
import { CurrentStatus } from "@/types/currentStatus";
import { Direction } from "@/types/direction.ts";

export type WorkItemNodeData = {
    label: string;
    notes: string;
    currentStatus: CurrentStatus;
    parents: WorkItemNode[];
    children: WorkItemNode[];
};

export type WorkItemNode = Node<WorkItemNodeData>;

export function createWorkItemNode(id: string, data: WorkItemNodeData, direction: Direction): WorkItemNode {
    return {
        id: id,
        data: data,
        targetPosition: direction === Direction.RL ? Position.Right : Position.Bottom,
        sourcePosition: direction === Direction.RL ? Position.Left : Position.Top,
        position: { x: 0, y: 0 },
    };
}

export function createNewDataObj(label: string, notes: string, currentStatus: CurrentStatus): WorkItemNodeData {
    return {
        label: label,
        notes: notes,
        currentStatus: currentStatus,
        parents: [],
        children: [],
    };
}
