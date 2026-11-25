import { type WorkItemNode } from "@/types/workItemNode";
import { type WorkItemEdge } from "./workItemEdge";

export type GetDataReturnType = {
    nodes: WorkItemNode[];
    edges: WorkItemEdge[];
};
