import { type PlanningAppState } from "@/renderer/store/store.ts";

export interface Command {
    doIt: (state: PlanningAppState) => void;
    undo: (state: PlanningAppState) => void;
}
