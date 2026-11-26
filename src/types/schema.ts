import { z } from "zod";

import { CurrentStatus } from "@/types/currentStatus.ts";
import { Direction } from "@/types/direction.ts";

export const GraphSchema = z.strictObject({
    id: z.uuidv7(),
    title: z.string(),
});
export type Graph = z.infer<typeof GraphSchema>;
export type GraphMetadata = Graph & {
    hasUnsavedChanges: boolean;
    isDeleted: boolean;
};
// TODO: z.iso.datetime() didn't work for created_at and last_updated. Find a different option
export const WorkItemSchemaDB = z.strictObject({
    id: z.uuidv7(),
    label: z.string(),
    notes: z.string(),
    currentStatus: z.enum(CurrentStatus),
    // created_at: z.string(),
    // last_updated: z.string(),
});

export type WorkItemDB = z.infer<typeof WorkItemSchemaDB>;

export const ParentChildRelationshipSchemaDB = z.strictObject({
    id: z.uuidv7(),
    source: z.uuidv7(),
    target: z.uuidv7(),
});
export type ParentChildRelationshipDB = z.infer<typeof ParentChildRelationshipSchemaDB>;

const settingsSchemaObj = {
    isApplyColor: z.boolean(),
    isAutoLayout: z.boolean(),
    direction: z.enum(Direction),
    isDarkMode: z.boolean(),
} as const;

export const SettingsObjSchema = z.strictObject(settingsSchemaObj);
export type SettingsObj = z.infer<typeof SettingsObjSchema>;

export const SettingsSchemaDB = z.strictObject({
    key: z.string(),
    value: z.string(),
});

export type SettingsDB = z.infer<typeof SettingsSchemaDB>;
// export type SettingDb = {
//     [K in keyof SettingsObj]: {
//         key: K;
//         value: SettingsObj[K];
//     };
// }[keyof SettingsObj];
export type Setting = Record<string, any>;

export const MatchingNodeDataSchema = z.strictObject({
    id: z.uuidv7(),
    label: z.string(),
    graphId: z.uuidv7(),
    graphTitle: z.string(),
});
export type MatchingNodeData = z.infer<typeof MatchingNodeDataSchema>;

export const uuidSchema = z.uuidv7();

export const keywordSchema = z
    .string()
    .nonempty("Search request with empty search keyword should not be submitted to main process.");

// export const SavedDataPayloadSchema = z.strictObject({
//     savedGraphData: SavedGraphData[];
//     newSettingsObj: SettingsObj;
// })
