import { v7 as uuidv7 } from "uuid";
import { app } from "electron";

import { sqlStatements } from "../db.ts";
import { CurrentStatus } from "@/types/currentStatus.ts";
import { type SettingsObj, type Setting, type Graph } from "@/types/schema.ts";
import { updateLastSavedAppState, updateLastSavedGraphState } from "@/main/lastSavedState.ts";
import { Direction } from "@/types/direction.ts";
import { createNewDataObj, createWorkItemNode, type WorkItemNode } from "@/types/workItemNode.ts";
import { createWorkItemEdge, type WorkItemEdge } from "@/types/workItemEdge.ts";

export function seedDatabase() {
    seedSettingsData();

    if (!app.isPackaged) {
        seedGraphData();
    }
}

function seedSettingsData(): void {
    const settings: Setting[] = [
        { key: "isApplyColor", value: false },
        { key: "isAutoLayout", value: false },
        { key: "direction", value: Direction.TB },
        { key: "isDarkMode", value: true },
    ];
    try {
        for (const setting of settings) {
            sqlStatements.upsertSettingsStmt.run(setting.key, JSON.stringify(setting.value));
        }
    } catch (e) {
        console.error("ERROR: Error happened while seeding. Unable to add settings into database.\n", e);
    }

    const settingsObj: Partial<SettingsObj> = {};
    for (const setting of settings) {
        settingsObj[setting.key as keyof SettingsObj] = setting.value;
    }

    updateLastSavedAppState(settingsObj as SettingsObj);
}

function seedGraphData(): void {
    // graphs
    const graphId1: string = uuidv7({
        msecs: 0,
        random: new Uint8Array(16).fill(0),
        seq: 0,
    });
    const graphTitle1 = "Graph 1";
    const graph: Graph = { id: graphId1, title: graphTitle1 };
    try {
        sqlStatements.insertGraphsStmt.run(graph.id, graph.title);
    } catch (e) {
        console.error("ERROR: Error happened while seeding. Unable to add graph into database.\n", e);
    }

    // items
    const loseWeightId: string = uuidv7();
    const exerciseId: string = uuidv7();
    const onDietId: string = uuidv7();
    const goToGymId: string = uuidv7();

    const nodes: WorkItemNode[] = [
        createWorkItemNode(loseWeightId, createNewDataObj("lose weight", "", CurrentStatus.UNRESOLVED)),
        createWorkItemNode(exerciseId, createNewDataObj("exercise", "", CurrentStatus.RESOLVED)),
        createWorkItemNode(onDietId, createNewDataObj("on diet", "", CurrentStatus.UNRESOLVED)),
        createWorkItemNode(goToGymId, createNewDataObj("go to gym", "", CurrentStatus.RESOLVED)),
    ];

    try {
        for (const node of nodes) {
            sqlStatements.insertItemsStmt.run(
                node.id,
                node.data.label,
                node.data.notes,
                node.data.currentStatus,
                graphId1,
            );
        }
    } catch (e) {
        console.error("ERROR: Error happened while seeding. Unable to add work items into database.\n", e);
    }

    // edges
    const edges: WorkItemEdge[] = [
        createWorkItemEdge(uuidv7(), loseWeightId, exerciseId),
        createWorkItemEdge(uuidv7(), loseWeightId, onDietId),
        createWorkItemEdge(uuidv7(), exerciseId, goToGymId),
    ];
    try {
        for (const edge of edges) {
            sqlStatements.insertEdgesStmt.run(edge.id, edge.source, edge.target, graphId1);
        }
    } catch (e) {
        console.error("ERROR: Error happened while seeding. Unable to add edges into database.\n", e);
    }

    updateLastSavedGraphState([
        {
            graphId: graphId1,
            newGraphTitle: graphTitle1,
            newNodes: nodes,
            newEdges: edges,
            isDeleted: false,
        },
    ]);
}
