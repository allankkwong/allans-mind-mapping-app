import { expect, test } from "vitest";
import { Edge } from "@xyflow/react";
import { v7 as uuidv7 } from "uuid";

import { addAdjacentNodesToDataObj, showOwnSubtreeOnly } from "./addAdjacentNodesToDataObj";
import { createWorkItemEdge } from "@/types/workItemEdge.ts";
import { createNewDataObj, createWorkItemNode, WorkItemNode } from "@/types/workItemNode.ts";
import { CurrentStatus } from "@/types/currentStatus.ts";

test("showOwnSubtreeOnly([], [])", () => {
    const loseWeightId: string = uuidv7();
    const exerciseId: string = uuidv7();
    const onDietId: string = uuidv7();
    const goToGymId: string = uuidv7();

    const loseWeightNode: WorkItemNode = createWorkItemNode(
        loseWeightId,
        createNewDataObj("lose weight", "", CurrentStatus.UNRESOLVED),
    );
    const exerciseNode: WorkItemNode = createWorkItemNode(
        exerciseId,
        createNewDataObj("exercise", "", CurrentStatus.RESOLVED),
    );
    const onDietNode: WorkItemNode = createWorkItemNode(onDietId, createNewDataObj("on diet", "", CurrentStatus.LATER));
    const goToGymNode: WorkItemNode = createWorkItemNode(
        goToGymId,
        createNewDataObj("go to gym", "", CurrentStatus.UNRESOLVED),
    );

    const nodes: WorkItemNode[] = [loseWeightNode, exerciseNode, onDietNode, goToGymNode];

    const edges: Edge[] = [
        createWorkItemEdge(uuidv7(), loseWeightId, exerciseId),
        createWorkItemEdge(uuidv7(), loseWeightId, onDietId),
        createWorkItemEdge(uuidv7(), exerciseId, goToGymId),
    ];

    const newNodes: WorkItemNode[] = addAdjacentNodesToDataObj(nodes, edges);

    expect(showOwnSubtreeOnly(exerciseNode, newNodes, true)).toStrictEqual([
        {
            ...loseWeightNode,
            data: {
                ...loseWeightNode.data,
                children: [exerciseNode, onDietNode],
                parents: [],
            },
            hidden: true,
        },
        {
            ...exerciseNode,
            data: {
                ...exerciseNode.data,
                children: [goToGymNode],
                parents: [loseWeightNode],
            },
            hidden: false,
        },
        {
            ...onDietNode,
            data: {
                ...onDietNode.data,
                children: [],
                parents: [loseWeightNode],
            },
            hidden: true,
        },
        {
            ...goToGymNode,
            data: {
                ...goToGymNode.data,
                children: [],
                parents: [exerciseNode],
            },
            hidden: false,
        },
    ]);
});

test("showOwnSubtreeOnly resolves the root from the node list by id", () => {
    const rootNode = createWorkItemNode(
        uuidv7(),
        createNewDataObj("root", "", CurrentStatus.UNRESOLVED),
    );
    const childNode = createWorkItemNode(
        uuidv7(),
        createNewDataObj("child", "", CurrentStatus.UNRESOLVED),
    );
    const nodes = [rootNode, childNode];
    addAdjacentNodesToDataObj(nodes, [createWorkItemEdge(uuidv7(), rootNode.id, childNode.id)]);

    const staleRootReference = {
        ...rootNode,
        data: { ...rootNode.data },
    };

    showOwnSubtreeOnly(staleRootReference, nodes, true);

    expect(rootNode.hidden).toBe(false);
    expect(childNode.hidden).toBe(false);
});
