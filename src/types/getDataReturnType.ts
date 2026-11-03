import { type Edge } from "@xyflow/react";
import type { WorkItemNode } from "@/types/workItemNode";
import type { SettingsObj } from "@/types/settingsObj";

export type GetDataReturnType = {
    nodes: WorkItemNode[];
    edges: Edge[];
    settings: SettingsObj;
};
