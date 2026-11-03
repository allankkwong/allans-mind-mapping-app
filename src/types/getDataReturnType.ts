import { type Edge } from "@xyflow/react";
import type { WorkItemNode } from "@/types/workItemNode";
import { SettingsObj } from "@/types/schema.ts";

export type GetDataReturnType = {
    nodes: WorkItemNode[];
    edges: Edge[];
    settings: SettingsObj;
};
