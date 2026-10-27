import { z } from "zod";

import { CurrentState } from "./types/currentState";

// TODO: z.iso.datetime() didn't work for created_at and last_updated. Find a different option
export const WorkItemSchemaDB = z.strictObject({
    id: z.int().positive(),
    label: z.string(),
    notes: z.string(),
    current_state: z.enum(CurrentState),
    // created_at: z.string(),
    // last_updated: z.string(),
});

export type WorkItemDB = z.infer<typeof WorkItemSchemaDB>;

export const ParentChildRelationshipSchemaDB = z.strictObject({
    id: z.int().positive(),
    source: z.int().positive(),
    target: z.int().positive(),
});
export type ParentChildRelationshipDB = z.infer<typeof ParentChildRelationshipSchemaDB>;
