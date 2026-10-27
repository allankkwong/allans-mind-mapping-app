import { Node, XYPosition } from "@xyflow/react";
import { CurrentState } from "@/types/currentState.ts";

export type WorkItemNodeData = {
    label: string;
    notes: string;
    currentState: CurrentState;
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
