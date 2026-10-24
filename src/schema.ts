import { z } from "zod";

export type CurrentState = "unresolved" | "resolved" | "later";

export const WorkItemSchemaDB = z.strictObject({
    id: z.int().positive(),
    label: z.string(),
    current_state: z.enum(["unresolved", "resolved", "later"]),
    created_at: z.iso.datetime(),
    last_updated: z.iso.datetime(),
});

export type WorkItemDB = z.infer<typeof WorkItemSchemaDB>;

export const ParentChildRelationshipSchemaDB = z.strictObject({
    id: z.int().positive(),
    source: z.int().positive(),
    target: z.int().positive(),
});
export type ParentChildRelationshipDB = z.infer<typeof ParentChildRelationshipSchemaDB>;
