import { type PlanningAppState } from "@/renderer/store/planningAppStore";

export interface Command {
    doIt: (state: PlanningAppState) => void;
    undo: (state: PlanningAppState) => void;
}
