import type { WorkItemNode } from "@/types/workItemNode.ts";
import { SettingsObj, Setting } from "@/types/schema.ts";
import { Direction } from "@/types/direction.ts";
import type { SavedGraphData } from "@/types/savedDataPayload.ts";
import { WorkItemEdge } from "@/types/workItemEdge";

export type GraphContent = {
    graphTitle: string;
    nodesMap: Map<string, WorkItemNode>;
    edgesMap: Map<string, WorkItemEdge>;
};

/**
 * lastSavedGraphsMap = {
 *      graphId: {
 *              graphTitle: string;
 *              nodesMap: new Map<string, WorkItemNode>();
 *              edgesMap = new Map<string, Edge>();
 *      }
 */
export const lastSavedGraphsMap = new Map<string, GraphContent>();

export let lastSavedSettingsObj: SettingsObj = {
    // will be overwritten after fetching user preferences from main process
    isApplyColor: false,
    isAutoLayout: false,
    direction: Direction.TB,
};

/**
 * This function updates lastSavedGraphsMap
 * @param savedGraphData savedGraphData object from payload object received from renderer process
 */
export function updateLastSavedGraphState(savedGraphData: SavedGraphData[]): void {
    for (const { graphId, newGraphTitle, newNodes, newEdges, isDeleted } of savedGraphData) {
        let graph: GraphContent | undefined = lastSavedGraphsMap.get(graphId);

        if (isDeleted) {
            lastSavedGraphsMap.delete(graphId);
            continue;
        }

        if (graph === undefined) {
            // if graph cannot be found in lastSavedGraphsMap, we create a new graph object and add to it
            // Examples:
            // - seedDatabase(): always cannot be found because we are starting from clean slate
            // - getGraphData(): cannot be found unless we deleted the database before starting the app (seedDatabase() already created the graph)
            const nodesMap = new Map<string, WorkItemNode>();
            for (const node of newNodes) {
                nodesMap.set(node.id, node);
            }

            const edgesMap = new Map<string, WorkItemEdge>();
            for (const edge of newEdges) {
                edgesMap.set(edge.id, edge);
            }

            graph = {
                graphTitle: newGraphTitle,
                nodesMap: nodesMap,
                edgesMap: edgesMap,
            };

            lastSavedGraphsMap.set(graphId, graph);
        } else {
            graph.graphTitle = newGraphTitle;
            for (const node of newNodes) {
                graph.nodesMap.set(node.id, node);
            }
            for (const edge of newEdges) {
                graph.edgesMap.set(edge.id, edge);
            }
        }
    }
}

/**
 * This function updates lastSavedSettingsObj
 * @param newSettingsObj newSettingsObj from payload object received from renderer process
 */
export function updateLastSavedAppState(newSettingsObj: SettingsObj): void {
    if (newSettingsObj !== undefined) {
        lastSavedSettingsObj = newSettingsObj;
    }
}

export type StateChange = {
    updatedGraphName: string | null;
    deletedGraphIds: string[];
    addedNodes: WorkItemNode[];
    updatedNodes: WorkItemNode[];
    deletedNodeIds: string[];
    addedEdges: WorkItemEdge[];
    updatedEdges: WorkItemEdge[];
    deletedEdgeIds: string[];
};

/**
 * Compare the last saved state vs. the new state received from frontend, then return the diff
 * @param graph the graph which the user edited on
 * @param newGraphTitle new graph title of the graph which the user edited on
 * @param newNodes new nodes received from user after user saved their work
 * @param newEdges new edges received from user after user saved their work
 * @returns The diff between old state vs. new state
 */
export function compareOldVsNewGraphState({
    graphId,
    newGraphTitle,
    newNodes,
    newEdges,
    isDeleted,
}: SavedGraphData): StateChange {
    const changes: StateChange = {
        updatedGraphName: null,
        deletedGraphIds: [],
        addedNodes: [],
        updatedNodes: [],
        deletedNodeIds: [],
        addedEdges: [],
        updatedEdges: [],
        deletedEdgeIds: [],
    };

    if (!lastSavedGraphsMap.has(graphId)) {
        // If graphId cannot be found in lastSavedGraphsMap, that means we have a newly created graph
        // that does not exist in the previous save
        // We first create a new empty GraphContent object and add it to lastSavedGraphsMap,
        // so that we can compare old vs. new graph state later
        lastSavedGraphsMap.set(graphId, {
            graphTitle: newGraphTitle,
            nodesMap: new Map<string, WorkItemNode>(),
            edgesMap: new Map<string, WorkItemEdge>(),
        });
    }

    const graph = lastSavedGraphsMap.get(graphId) as GraphContent;

    if (isDeleted) {
        changes.deletedGraphIds.push(graphId);

        // delete all nodes of that graph
        for (const oldNodeId of graph.nodesMap.keys()) {
            changes.deletedNodeIds.push(oldNodeId);
        }

        // delete all edges of that graph
        for (const oldEdgeId of graph.edgesMap.keys()) {
            changes.deletedEdgeIds.push(oldEdgeId);
        }

        return changes;
    }

    // Handle change of graph name
    if (graph.graphTitle !== newGraphTitle) {
        changes.updatedGraphName = newGraphTitle;
    }

    // --------------------------------------------------------------------------------------------------
    // Convert newNodes and newEdges to Maps for O(1) retrival and deletion
    const newNodesMap = new Map<string, WorkItemNode>();
    for (const node of newNodes) {
        newNodesMap.set(node.id, node);
    }
    const newEdgesMap = new Map<string, WorkItemEdge>();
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
            const oldEdge: WorkItemEdge = graph.edgesMap.get(newEdge.id) as WorkItemEdge;
            if (oldEdge.source !== newEdge.source || oldEdge.target !== newEdge.target) {
                changes.updatedEdges.push(newEdge);
            }
        } else {
            // Handle adding new edges
            changes.addedEdges.push(newEdge);
        }
    }
    return changes;
}

export function compareOldVsNewAppState(newSettingsObj: SettingsObj): Setting[] {
    console.log("\n==========================================");
    console.log("saving:");
    console.log("newSettingsObj:", newSettingsObj);
    const updatedSettings: Setting[] = [];

    // --------------------------------------------------------------------------------------------------
    // Handle updated settings
    console.log("Object.entries(newSettingsObj)", Object.entries(newSettingsObj));
    for (const [settingType, newSettingValue] of Object.entries(newSettingsObj)) {
        console.log("---------------------------------");
        console.log("settingType:", settingType);

        if (!Object.hasOwn(lastSavedSettingsObj, settingType)) {
            throw new Error("Trying to access setting type that does not exist in lastSavedSettingsObj.");
        }
        console.log("lastSavedSettingsObj[settingType]:", lastSavedSettingsObj[settingType as keyof SettingsObj]);
        console.log("newSettingValue", newSettingValue);
        if (lastSavedSettingsObj[settingType as keyof SettingsObj] !== newSettingValue) {
            updatedSettings.push({ key: settingType, value: newSettingValue });
        }
    }
    console.log("updatedSettings:", updatedSettings);
    return updatedSettings;
}
