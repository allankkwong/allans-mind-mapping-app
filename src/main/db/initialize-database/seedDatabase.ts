import { v7 as uuidv7 } from "uuid";

import { sqlStatements } from "../db.ts";
import { CurrentStatus } from "@/types/currentStatus.ts";
import { SettingsObj, Setting } from "@/types/schema.ts";
import { lastSavedGraphsMap, updateLastSavedState } from "@/main/lastSavedState.ts";
import { Direction } from "@/types/direction.ts";
import { createNewDataObj, createWorkItemNode, WorkItemNode } from "@/types/workItemNode.ts";
import { createWorkItemEdge } from "@/types/workItemEdge.ts";
import { Edge } from "@xyflow/react";

export function seedDatabase() {
    // seed database

    // graphs
    const graph1Id: string = uuidv7({
        msecs: 0,
        random: new Uint8Array(16).fill(0),
        seq: 0,
    });
    const graph = { id: graph1Id, name: "Graph 1" };
    try {
        sqlStatements.insertGraphsStmt.run(graph.id, graph.name);
    } catch (e) {
        console.error("ERROR: Error happened while seeding. Unable to add graph into database.\n", e);
    }

    // items
    const loseWeightId: string = uuidv7();
    const exerciseId: string = uuidv7();
    const onDietId: string = uuidv7();

    const nodes: WorkItemNode[] = [
        createWorkItemNode(loseWeightId, createNewDataObj("lose weight", "", CurrentStatus.UNRESOLVED)),
        createWorkItemNode(exerciseId, createNewDataObj("exercise", "", CurrentStatus.RESOLVED)),
        createWorkItemNode(onDietId, createNewDataObj("on diet", "", CurrentStatus.LATER)),
    ];

    try {
        for (const node of nodes) {
            sqlStatements.insertItemsStmt.run(
                node.id,
                node.data.label,
                node.data.notes,
                node.data.currentStatus,
                graph1Id,
            );
        }
    } catch (e) {
        console.error("ERROR: Error happened while seeding. Unable to add work items into database.\n", e);
    }

    const edges = [
        createWorkItemEdge(uuidv7(), loseWeightId, exerciseId),
        createWorkItemEdge(uuidv7(), loseWeightId, onDietId),
    ];
    try {
        for (const edge of edges) {
            sqlStatements.insertEdgesStmt.run(edge.id, edge.source, edge.target, graph1Id);
        }
    } catch (e) {
        console.error("ERROR: Error happened while seeding. Unable to add edges into database.\n", e);
    }

    const settings: Setting[] = [
        { key: "isApplyColor", value: false },
        { key: "isAutoLayout", value: false },
        { key: "direction", value: Direction.TB },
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

    const newGraphObj = {
        graphName: "",
        nodesMap: new Map<string, WorkItemNode>(),
        edgesMap: new Map<string, Edge>(),
        settingsObj: settingsObj as SettingsObj,
    };
    lastSavedGraphsMap.set(graph1Id, newGraphObj);

    updateLastSavedState(graph1Id, graph.name, nodes, edges, settingsObj as SettingsObj);
}
