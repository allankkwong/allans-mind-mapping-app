import { toast } from "@/components/ui/toast";

import { type WorkItemNode } from "@/types/workItemNode";

export function getSelectedNode(nodes: WorkItemNode[], toastDescription: string): WorkItemNode | null {
    const selectedNodes = nodes.filter((node) => node.selected);

    if (selectedNodes.length === 0) {
        return null;
    }

    if (selectedNodes.length >= 2) {
        toast.add({
            type: "error",
            description: `To ${toastDescription}, please select only one node`,
            priority: "high",
        });
        return null;
    }

    return selectedNodes[0];
}
