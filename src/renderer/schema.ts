import { z } from "zod";

import { CurrentStatus } from "../types/currentStatus";

// TODO: z.iso.datetime() didn't work for created_at and last_updated. Find a different option
export const WorkItemSchemaDB = z.strictObject({
    id: z.uuidv7(),
    label: z.string(),
    notes: z.string(),
    current_status: z.enum(CurrentStatus),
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
