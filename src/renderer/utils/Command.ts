import { PlanningAppState } from "../store.ts";

export interface Command {
    doIt: (state: PlanningAppState) => void;
    undo: (state: PlanningAppState) => void;
}
