import { Node } from "@xyflow/react";
import { CurrentStatus } from "@/types/currentStatus";

export type WorkItemNodeData = {
    label: string;
    notes: string;
    currentStatus: CurrentStatus;
    parents?: WorkItemNode[];
    children?: WorkItemNode[];
};

// export class WorkItemNode {
//     id: string;
//     data: WorkItemNodeData;
//     position: XYPosition;
//     constructor(id: string, label, position: XYPosition) {
//         this.id = id;
//         this.data = data;
//         this.position = position;
//     }
// }

export type WorkItemNode = Node<WorkItemNodeData>;
