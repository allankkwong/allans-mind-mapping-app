import { PlanningAppState } from "../store.ts";
import { Command } from "./Command.ts";

export class MoveNodeCommand implements Command {
    constructor(
        private nodeId: string,
        private oldPosition: { x: number; y: number },
        private newPosition: { x: number; y: number },
    ) {}

    execute(state: PlanningAppState): PlanningAppState {
        return {
            ...state,
            nodes: state.nodes.map((node) =>
                node.id === this.nodeId ? { ...node, position: this.newPosition } : node,
            ),
        };
    }

    undo(state: PlanningAppState): PlanningAppState {
        return {
            ...state,
            nodes: state.nodes.map((node) =>
                node.id === this.nodeId ? { ...node, position: this.oldPosition } : node,
            ),
        };
    }
}
