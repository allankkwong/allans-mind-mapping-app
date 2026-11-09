import type { WorkItemNode } from "@/types/workItemNode.ts";
import { type Edge } from "@xyflow/react";
import { SettingsObj } from "@/types/schema.ts";

export type SaveDataVariables = {
    graphId: string;
    nodes: WorkItemNode[];
    edges: Edge[];
    settingsObj: SettingsObj;
};
