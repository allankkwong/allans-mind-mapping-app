import { WorkItemEdge, EdgeType } from "@/types/workItemEdge";
import { WorkItemNode, NodeType } from "@/types/workItemNode";

export function isNewConnectedNodeLabelInputOpen(nodes: WorkItemNode[], edges: WorkItemEdge[]): boolean {
    const hasTempNode: boolean = nodes.find((node) => node.type === NodeType.tempConnectedNode) !== undefined;
    const hasTempEdge: boolean = edges.find((edge) => edge.data.type === EdgeType.tempEdge) !== undefined;

    return hasTempNode && hasTempEdge;
}

export function isNewIsolatedNodeLabelInputOpen(nodes: WorkItemNode[]): boolean {
    const hasTempNode: boolean = nodes.find((node) => node.type === NodeType.tempIsolatedNode) !== undefined;
    return hasTempNode;
}
