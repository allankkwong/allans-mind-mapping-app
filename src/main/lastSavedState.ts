import type { WorkItemNode } from "@/types/workItemNode";
import type { Edge } from "@xyflow/react";
import type { SettingsObj } from "@/types/settingsObj";

const lastSavedNodesMap = new Map<string, WorkItemNode>();
const lastSavedEdgesMap = new Map<string, Edge>();
const lastSavedSettingsObj: SettingsObj = {};
export let lastSavedIsApplyColor: boolean;
export let lastSavedIsAutoLayout: boolean;

export function updateLastSavedState(newNodes: WorkItemNode[], newEdges: Edge[], newSettingsObj: SettingsObj): void {
    for (const node of newNodes) {
        lastSavedNodesMap.set(node.id, node);
    }
    for (const edge of newEdges) {
        lastSavedEdgesMap.set(edge.id, edge);
    }
    Object.assign(lastSavedSettingsObj, newSettingsObj);
}

export type StateChange = {
    addedNodes: WorkItemNode[];
    updatedNodes: WorkItemNode[];
    deletedNodeIds: string[];
    addedEdges: Edge[];
    updatedEdges: Edge[];
    deletedEdgeIds: string[];
    updatedSettings: SettingsObj[];
};

/**
 * Compare the last saved state vs. the new state received from frontend, then return the diff
 * @param newNodes new nodes received from user after user saved their work
 * @param newEdges new edges received from user after user saved their work
 * @returns The diff between old state vs. new state
 */
export function compareOldVsNewState(
    newNodes: WorkItemNode[],
    newEdges: Edge[],
    newSettingsObj: SettingsObj,
): StateChange {
    const changes: StateChange = {
        addedNodes: [],
        updatedNodes: [],
        deletedNodeIds: [],
        addedEdges: [],
        updatedEdges: [],
        deletedEdgeIds: [],
        updatedSettings: [],
    };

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
    for (const oldNodeId of lastSavedNodesMap.keys()) {
        if (!newNodesMap.has(oldNodeId)) {
            changes.deletedNodeIds.push(oldNodeId);
        }
    }

    for (const newNode of newNodes) {
        if (lastSavedNodesMap.has(newNode.id)) {
            // Handle updating existing nodes
            const oldDataObj = lastSavedNodesMap.get(newNode.id)!.data;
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
    for (const oldEdgeId of lastSavedEdgesMap.keys()) {
        if (!newEdgesMap.has(oldEdgeId)) {
            changes.deletedEdgeIds.push(oldEdgeId);
        }
    }
    for (const newEdge of newEdges) {
        if (lastSavedEdgesMap.has(newEdge.id)) {
            // Handle updating existing edges
            const oldEdge: Edge = lastSavedEdgesMap.get(newEdge.id) as Edge;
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
    for (const [settingType, newSettingValue] of newSettingsObj.entries()) {
        if (Object.hasOwn(lastSavedSettingsObj, settingType)) {
            if (lastSavedSettingsObj[settingType] !== newSettingValue) {
                changes.updatedSettings.push({ key: settingType, value: newSettingValue });
            }
        } else {
            throw new Error("Trying to access setting type that does not exist in lastSavedSettingsObj.");
        }
    }

    console.log("changes:", changes);
    return changes;
}
