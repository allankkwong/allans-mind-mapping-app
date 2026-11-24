import { type IpcMainInvokeEvent } from "electron";
import type { GetDataReturnType } from "@/types/getDataReturnType.ts";
import { WorkItemNode, createWorkItemNode, createNewDataObj } from "@/types/workItemNode";
import { sqlStatements } from "../db.ts";
import { GraphSchema, type Graph, WorkItemSchemaDB, ParentChildRelationshipSchemaDB } from "@/types/schema.ts";
import { createWorkItemEdge, WorkItemEdge } from "@/types/workItemEdge.ts";
import { updateLastSavedState } from "@/main/lastSavedState.ts";

/**
 * This function does the following:
 * 1. Read app data from the database
 * 2. Check whether the data received from database satisfies the schema defined in Zod
 * 3. Convert the format of the data to match the data format required by the renderer process
 * 3. Copy the current state to the in-memory state stored in lastSavedState.ts
 *    so that when the user saves the data, we can compare the changes the user made since the last save
 * 4. Return the app data
 * @param event event object
 * @param graphId id of the graph that was updated by the user
 * @returns App data read from the database, which will be sent to the renderer process
 */
export async function getGraphData(_event: IpcMainInvokeEvent, graphId: string): Promise<GetDataReturnType> {
    // TODO: split function into different layers/services for easier testing

    const graph = getGraphFromDb(graphId);
    const nodes = getNodesFromDb(graphId);
    const edges = getEdgesFromDb(graphId);

    // --------------------------------------------------------------------------------------------------

    updateLastSavedState({
        savedGraphData: [
            {
                graphId: graphId,
                newGraphTitle: graph.title,
                newNodes: nodes,
                newEdges: edges,
                isDeleted: false,
            },
        ],
    });

    // TODO: Change return value to return a promise which rejects when something failed
    return {
        nodes: nodes,
        edges: edges,
    };
}

function getGraphFromDb(graphId: string): Graph {
    // get() method returns undefined if cannot find any match in database
    const graph = sqlStatements.selectGraphStmt.get(graphId);
    return GraphSchema.parse(graph);
}

function getNodesFromDb(graphId: string): WorkItemNode[] {
    return sqlStatements.selectItemsStmt.all(graphId).map((item) => {
        const parsedWorkItem = WorkItemSchemaDB.parse(item);

        return createWorkItemNode(
            parsedWorkItem.id,
            createNewDataObj(parsedWorkItem.label, parsedWorkItem.notes, parsedWorkItem.currentStatus),
        );
    });
}

function getEdgesFromDb(graphId: string): WorkItemEdge[] {
    return sqlStatements.selectEdgesStmt.all(graphId).map((pcr) => {
        const parsedPcr = ParentChildRelationshipSchemaDB.parse(pcr);

        return createWorkItemEdge(parsedPcr.id, parsedPcr.source, parsedPcr.target);
    });
}
