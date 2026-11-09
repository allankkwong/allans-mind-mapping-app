import type { WorkItemNode } from "@/types/workItemNode";
import type { Edge } from "@xyflow/react";
import { SettingsObj, Setting } from "@/types/schema.ts";
import { Direction } from "@/types/direction.ts";

export type GraphContent = {
    graphName: string;
    nodesMap: Map<string, WorkItemNode>;
    edgesMap: Map<string, Edge>;
    // settingsObj: SettingsObj;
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
 * @param newGraphName
 * @param newNodes
 * @param newEdges
 * @param newSettingsObj
 */
export function updateLastSavedState(
    graphId: string,
    newGraphName: string,
    newNodes: WorkItemNode[],
    newEdges: Edge[],
    newSettingsObj: SettingsObj = lastSavedSettingsObj,
): void {
    let graph: GraphContent | undefined = lastSavedGraphsMap.get(graphId);

    if (graph === undefined) {
        // if graph cannot be found in lastSavedGraphsMap, we create a new graph object and add to it
        // Examples:
        // - seedDatabase(): always cannot be found because we are starting from clean slate
        // - getData(): cannot be found unless we deleted the database before starting the app (seedDatabase() already created the graph)
        // - saveData(): cannot be found if user created a new graph then saved
        const nodesMap = new Map<string, WorkItemNode>();
        for (const node of newNodes) {
            nodesMap.set(node.id, node);
        }

        const edgesMap = new Map<string, Edge>();
        for (const edge of newEdges) {
            edgesMap.set(edge.id, edge);
        }

        graph = {
            graphName: newGraphName,
            nodesMap: new Map<string, WorkItemNode>(),
            edgesMap: new Map<string, Edge>(),
            // settingsObj: newSettingsObj,
        };

        lastSavedGraphsMap.set(graphId, graph);
    } else {
        graph.graphName = newGraphName;
        for (const node of newNodes) {
            graph.nodesMap.set(node.id, node);
        }
        for (const edge of newEdges) {
            graph.edgesMap.set(edge.id, edge);
        }
        // Object.assign(graph.settingsObj, newSettingsObj);
    }

    lastSavedSettingsObj = newSettingsObj;
}

export type StateChange = {
    updatedGraphName: string | null;
    addedNodes: WorkItemNode[];
    updatedNodes: WorkItemNode[];
    deletedNodeIds: string[];
    addedEdges: Edge[];
    updatedEdges: Edge[];
    deletedEdgeIds: string[];
    updatedSettings: Setting[];
};

/**
 * Compare the last saved state vs. the new state received from frontend, then return the diff
 * @param graph the graph which the user edited on
 * @param newNodes new nodes received from user after user saved their work
 * @param newEdges new edges received from user after user saved their work
 * @returns The diff between old state vs. new state
 */
export function compareOldVsNewState(
    graphId: string,
    newGraphName: string,
    newNodes: WorkItemNode[],
    newEdges: Edge[],
    newSettingsObj: SettingsObj,
): StateChange {
    const changes: StateChange = {
        updatedGraphName: null,
        addedNodes: [],
        updatedNodes: [],
        deletedNodeIds: [],
        addedEdges: [],
        updatedEdges: [],
        deletedEdgeIds: [],
        updatedSettings: [],
    };
    const graph = lastSavedGraphsMap.get(graphId) as GraphContent;

    // Handle change of graph name
    if (graph.graphName !== newGraphName) {
        changes.updatedGraphName = newGraphName;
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
    for (const [settingType, newSettingValue] of Object.entries(newSettingsObj)) {
        if (Object.hasOwn(graph.settingsObj, settingType)) {
            if (graph.settingsObj[settingType as keyof SettingsObj] !== newSettingValue) {
                changes.updatedSettings.push({ key: settingType, value: newSettingValue });
            }
        } else {
            throw new Error("Trying to access setting type that does not exist in lastSavedSettingsObj.");
        }
    }

    // console.log("changes:", changes);
    return changes;
}
