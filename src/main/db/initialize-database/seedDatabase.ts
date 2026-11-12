import { v7 as uuidv7 } from "uuid";
import { Edge } from "@xyflow/react";

import { sqlStatements } from "../db.ts";
import { CurrentStatus } from "@/types/currentStatus.ts";
import { SettingsObj, Setting, Graph } from "@/types/schema.ts";
import { updateLastSavedState } from "@/main/lastSavedState.ts";
import { Direction } from "@/types/direction.ts";
import { createNewDataObj, createWorkItemNode, WorkItemNode } from "@/types/workItemNode.ts";
import { createWorkItemEdge } from "@/types/workItemEdge.ts";

export function seedDatabase() {
    // seed database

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
        createWorkItemNode(onDietId, createNewDataObj("on diet", "", CurrentStatus.LATER)),
        createWorkItemNode(goToGymId, createNewDataObj("go to gym", "", CurrentStatus.UNRESOLVED)),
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

    const edges: Edge[] = [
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

    // updateLastSavedState(graph1Id, graph.title, nodes, edges, settingsObj as SettingsObj);
    console.log(
        JSON.stringify(
            {
                graphData: [
                    {
                        graphId: graphId1,
                        newGraphTitle: graphTitle1,
                        newNodes: nodes,
                        newEdges: edges,
                    },
                ],
                newSettingsObj: settingsObj as SettingsObj,
            },
            null,
            2,
        ),
    );
    updateLastSavedState({
        graphData: [
            {
                graphId: graphId1,
                newGraphTitle: graphTitle1,
                newNodes: nodes,
                newEdges: edges,
            },
        ],
        newSettingsObj: settingsObj as SettingsObj,
    });
}
