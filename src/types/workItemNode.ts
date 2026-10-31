import { Node } from "@xyflow/react";
import { CurrentStatus } from "@/types/currentStatus";

export type WorkItemNodeData = {
    label: string;
    notes: string;
    currentStatus: CurrentStatus;
    parents?: WorkItemNode[];
    children?: WorkItemNode[];
};

export type WorkItemNode = Node<WorkItemNodeData>;
