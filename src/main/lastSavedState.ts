import type { Edge } from "@xyflow/react";

import type { WorkItemNode } from "@/types/workItemNode";
import { SettingsObj, Setting } from "@/types/schema.ts";
import { Direction } from "@/types/direction.ts";
import type { SavedGraphData } from "@/types/savedDataPayload";

export type GraphContent = {
    graphName: string;
    nodesMap: Map<string, WorkItemNode>;
    edgesMap: Map<string, Edge>;
};

/**
 * graphsMap = {
 *      graphId: {
 *              lastSavedGraphName: string;
 *              lastSavedNodesMap: new Map<string, WorkItemNode>();
 *              lastSavedEdgesMap = new Map<string, Edge>();
 *      }
 */
export const lastSavedGraphsMap = new Map<string, GraphContent>();

export let lastSavedSettingsObj: SettingsObj = {
    // will be overwritten after fetching user preferences from main process
    isApplyColor: false,
    isAutoLayout: false,
    direction: Direction.BT,
};

/**
 * This function updates lastSavedGraphsMap
 * @param graphId
 * @param newGraphTitle
 * @param newNodes
 * @param newEdges
 * @param newSettingsObj
 */
export function updateLastSavedState(payload: { graphData: SavedGraphData[]; newSettingsObj?: SettingsObj }): void {
    for (const graphData of payload.graphData) {
        let graph: GraphContent | undefined = lastSavedGraphsMap.get(graphData.graphId);

        if (graph === undefined) {
            // if graph cannot be found in lastSavedGraphsMap, we create a new graph object and add to it
            // Examples:
            // - seedDatabase(): always cannot be found because we are starting from clean slate
            // - getData(): cannot be found unless we deleted the database before starting the app (seedDatabase() already created the graph)
            // - saveData(): cannot be found if user created a new graph then saved
            const nodesMap = new Map<string, WorkItemNode>();
            for (const node of graphData.newNodes) {
                nodesMap.set(node.id, node);
            }

            const edgesMap = new Map<string, Edge>();
            for (const edge of graphData.newEdges) {
                edgesMap.set(edge.id, edge);
            }

            graph = {
                graphName: graphData.newGraphTitle,
                nodesMap: new Map<string, WorkItemNode>(),
                edgesMap: new Map<string, Edge>(),
                // settingsObj: newSettingsObj,
            };

            lastSavedGraphsMap.set(graphData.graphId, graph);
        } else {
            graph.graphName = graphData.newGraphTitle;
            for (const node of graphData.newNodes) {
                graph.nodesMap.set(node.id, node);
            }
            for (const edge of graphData.newEdges) {
                graph.edgesMap.set(edge.id, edge);
            }
            // Object.assign(graph.settingsObj, newSettingsObj);
        }
    }

    if (payload.newSettingsObj !== undefined) {
        lastSavedSettingsObj = payload.newSettingsObj;
    }
}

export type StateChange = {
    updatedGraphName: string | null;
    addedNodes: WorkItemNode[];
    updatedNodes: WorkItemNode[];
    deletedNodeIds: string[];
    addedEdges: Edge[];
    updatedEdges: Edge[];
    deletedEdgeIds: string[];
    // updatedSettings: Setting[];
};

/**
 * Compare the last saved state vs. the new state received from frontend, then return the diff
 * @param graph the graph which the user edited on
 * @param newGraphTitle new graph title of the graph which the user edited on
 * @param newNodes new nodes received from user after user saved their work
 * @param newEdges new edges received from user after user saved their work
 * @returns The diff between old state vs. new state
 */
export function compareOldVsNewGraphState(
    graphId: string,
    newGraphTitle: string,
    newNodes: WorkItemNode[],
    newEdges: Edge[],
    // newSettingsObj: SettingsObj,
): StateChange {
    const changes: StateChange = {
        updatedGraphName: null,
        addedNodes: [],
        updatedNodes: [],
        deletedNodeIds: [],
        addedEdges: [],
        updatedEdges: [],
        deletedEdgeIds: [],
        // updatedSettings: [],
    };
    const graph = lastSavedGraphsMap.get(graphId) as GraphContent;

    // Handle change of graph name
    if (graph.graphName !== newGraphTitle) {
        changes.updatedGraphName = newGraphTitle;
    }

    // --------------------------------------------------------------------------------------------------
    // Convert newNodes and newEdges to Maps for O(1) retrival and deletion
    const newNodesMap: Map<string, WorkItemNode> = new Map<string, WorkItemNode>();
    for (const node of newNodes) {
        newNodesMap.set(node.id, node);
    }
    const newEdgesMap: Map<string, Edge> = new Map<string, Edge>();
    for (const edge of newEdges) {
        newEdgesMap.set(edge.id, edge);
    }
    // --------------------------------------------------------------------------------------------------
    // Handle deleted nodes
    for (const oldNodeId of graph.nodesMap.keys()) {
        if (!newNodesMap.has(oldNodeId)) {
            changes.deletedNodeIds.push(oldNodeId);
        }
    }

    for (const newNode of newNodes) {
        if (graph.nodesMap.has(newNode.id)) {
            // Handle updating existing nodes
            const oldDataObj = graph.nodesMap.get(newNode.id)!.data;
            const newDataObj = newNode.data;
            if (
                oldDataObj.label !== newDataObj.label ||
                oldDataObj.notes !== newDataObj.notes ||
                oldDataObj.currentStatus !== newDataObj.currentStatus
            ) {
                changes.updatedNodes.push(newNode);
            }
        } else {
            // Handle adding new nodes
            changes.addedNodes.push(newNode);
        }
    }

    // --------------------------------------------------------------------------------------------------
    // Handle deleted edges
    for (const oldEdgeId of graph.edgesMap.keys()) {
        if (!newEdgesMap.has(oldEdgeId)) {
            changes.deletedEdgeIds.push(oldEdgeId);
        }
    }
    for (const newEdge of newEdges) {
        if (graph.edgesMap.has(newEdge.id)) {
            // Handle updating existing edges
            const oldEdge: Edge = graph.edgesMap.get(newEdge.id) as Edge;
            if (oldEdge.source !== newEdge.source || oldEdge.target !== newEdge.target) {
                changes.updatedEdges.push(newEdge);
            }
        } else {
            // Handle adding new edges
            changes.addedEdges.push(newEdge);
        }
    }
    // --------------------------------------------------------------------------------------------------
    // Handle updated settings
    // for (const [settingType, newSettingValue] of Object.entries(newSettingsObj)) {
    //     if (Object.hasOwn(graph.settingsObj, settingType)) {
    //         if (graph.settingsObj[settingType as keyof SettingsObj] !== newSettingValue) {
    //             changes.updatedSettings.push({ key: settingType, value: newSettingValue });
    //         }
    //     } else {
    //         throw new Error("Trying to access setting type that does not exist in lastSavedSettingsObj.");
    //     }
    // }

    // console.log("changes:", changes);
    return changes;
}

export function compareOldVsNewAppState(newSettingsObj: SettingsObj): Setting[] {
    const updatedSettings: Setting[] = [];

    // --------------------------------------------------------------------------------------------------
    // Handle updated settings
    for (const [settingType, newSettingValue] of Object.entries(newSettingsObj)) {
        if (Object.hasOwn(newSettingsObj, settingType)) {
            if (newSettingsObj[settingType as keyof SettingsObj] !== newSettingValue) {
                updatedSettings.push({ key: settingType, value: newSettingValue });
            }
        } else {
            throw new Error("Trying to access setting type that does not exist in lastSavedSettingsObj.");
        }
    }
    return updatedSettings;
}
