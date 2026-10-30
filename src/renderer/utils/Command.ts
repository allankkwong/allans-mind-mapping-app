import { PlanningAppState } from "../store.ts";

export interface Command {
    execute: (state: PlanningAppState) => PlanningAppState;
    undo: (state: PlanningAppState) => PlanningAppState;
}
