import { expect, test } from "vitest";
import { v7 as uuidv7 } from "uuid";

import { addAdjacentNodesToDataObj } from "./addAdjacentNodesToDataObj";
import { createWorkItemEdge, WorkItemEdge } from "@/types/workItemEdge.ts";
import { createNewDataObj, createWorkItemNode, WorkItemNode } from "@/types/workItemNode.ts";
import { CurrentStatus } from "@/types/currentStatus.ts";

test("addAdjacentNodesToDataObj([], [])", () => {
    const nodes: WorkItemNode[] = [];

    const edges: WorkItemEdge[] = [];

    expect(addAdjacentNodesToDataObj(nodes, edges)).toStrictEqual([]);
});

test("addAdjacentNodesToDataObj([loseWeightNode], [])", () => {
    const loseWeightId: string = uuidv7();

    const loseWeightNode: WorkItemNode = createWorkItemNode(
        loseWeightId,
        createNewDataObj("lose weight", "", CurrentStatus.UNRESOLVED),
    );

    const nodes: WorkItemNode[] = [loseWeightNode];

    const edges: WorkItemEdge[] = [];

    expect(addAdjacentNodesToDataObj(nodes, edges)).toStrictEqual([
        {
            ...loseWeightNode,
            data: {
                ...loseWeightNode.data,
                children: [],
                parents: [],
            },
        },
    ]);
});

test("addAdjacentNodesToDataObj([loseWeightNode, exerciseNode, onDietNode], [])", () => {
    const loseWeightId: string = uuidv7();
    const exerciseId: string = uuidv7();
    const onDietId: string = uuidv7();

    const loseWeightNode: WorkItemNode = createWorkItemNode(
        loseWeightId,
        createNewDataObj("lose weight", "", CurrentStatus.UNRESOLVED),
    );
    const exerciseNode: WorkItemNode = createWorkItemNode(
        exerciseId,
        createNewDataObj("exercise", "", CurrentStatus.RESOLVED),
    );

    const onDietNode: WorkItemNode = createWorkItemNode(
        onDietId,
        createNewDataObj("on diet", "", CurrentStatus.UNRESOLVED),
    );

    const nodes: WorkItemNode[] = [loseWeightNode, exerciseNode, onDietNode];

    const edges: WorkItemEdge[] = [];

    expect(addAdjacentNodesToDataObj(nodes, edges)).toStrictEqual([
        {
            ...loseWeightNode,
            data: {
                ...loseWeightNode.data,
                children: [],
                parents: [],
            },
        },
        {
            ...exerciseNode,
            data: {
                ...exerciseNode.data,
                children: [],
                parents: [],
            },
        },
        {
            ...onDietNode,
            data: {
                ...onDietNode.data,
                children: [],
                parents: [],
            },
        },
    ]);
});

test("addAdjacentNodesToDataObj([loseWeightNode, exerciseNode], [])", () => {
    const loseWeightId: string = uuidv7();
    const exerciseId: string = uuidv7();

    const loseWeightNode: WorkItemNode = createWorkItemNode(
        loseWeightId,
        createNewDataObj("lose weight", "", CurrentStatus.UNRESOLVED),
    );
    const exerciseNode: WorkItemNode = createWorkItemNode(
        exerciseId,
        createNewDataObj("exercise", "", CurrentStatus.RESOLVED),
    );

    const nodes: WorkItemNode[] = [loseWeightNode, exerciseNode];

    const edges: WorkItemEdge[] = [createWorkItemEdge(uuidv7(), loseWeightId, exerciseId)];

    expect(addAdjacentNodesToDataObj(nodes, edges)).toStrictEqual([
        {
            ...loseWeightNode,
            data: {
                ...loseWeightNode.data,
                children: [exerciseNode],
                parents: [],
            },
        },
        {
            ...exerciseNode,
            data: {
                ...exerciseNode.data,
                children: [],
                parents: [loseWeightNode],
            },
        },
    ]);
});

test("addAdjacentNodesToDataObj([loseWeightNode, exerciseNode, onDietNode], [loseWeightId -> exerciseId, loseWeightId -> onDietId])", () => {
    const loseWeightId: string = uuidv7();
    const exerciseId: string = uuidv7();
    const onDietId: string = uuidv7();

    const loseWeightNode: WorkItemNode = createWorkItemNode(
        loseWeightId,
        createNewDataObj("lose weight", "", CurrentStatus.UNRESOLVED),
    );
    const exerciseNode: WorkItemNode = createWorkItemNode(
        exerciseId,
        createNewDataObj("exercise", "", CurrentStatus.RESOLVED),
    );

    const onDietNode: WorkItemNode = createWorkItemNode(
        onDietId,
        createNewDataObj("on diet", "", CurrentStatus.UNRESOLVED),
    );

    const nodes: WorkItemNode[] = [loseWeightNode, exerciseNode, onDietNode];

    const edges: WorkItemEdge[] = [
        createWorkItemEdge(uuidv7(), loseWeightId, exerciseId),
        createWorkItemEdge(uuidv7(), loseWeightId, onDietId),
    ];

    expect(addAdjacentNodesToDataObj(nodes, edges)).toStrictEqual([
        {
            ...loseWeightNode,
            data: {
                ...loseWeightNode.data,
                children: [exerciseNode, onDietNode],
                parents: [],
            },
        },
        {
            ...exerciseNode,
            data: {
                ...exerciseNode.data,
                children: [],
                parents: [loseWeightNode],
            },
        },
        {
            ...onDietNode,
            data: {
                ...onDietNode.data,
                children: [],
                parents: [loseWeightNode],
            },
        },
    ]);
});

test("addAdjacentNodesToDataObj([loseWeightNode, exerciseNode, onDietNode, goToGymNode], [loseWeightId -> exerciseId, loseWeightId -> onDietId, exerciseId -> goToGymId])", () => {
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
    const onDietNode: WorkItemNode = createWorkItemNode(
        onDietId,
        createNewDataObj("on diet", "", CurrentStatus.UNRESOLVED),
    );
    const goToGymNode: WorkItemNode = createWorkItemNode(
        goToGymId,
        createNewDataObj("go to gym", "", CurrentStatus.UNRESOLVED),
    );
    const nodes: WorkItemNode[] = [loseWeightNode, exerciseNode, onDietNode, goToGymNode];

    const edges: WorkItemEdge[] = [
        createWorkItemEdge(uuidv7(), loseWeightId, exerciseId),
        createWorkItemEdge(uuidv7(), loseWeightId, onDietId),
        createWorkItemEdge(uuidv7(), exerciseId, goToGymId),
    ];

    expect(addAdjacentNodesToDataObj(nodes, edges)).toStrictEqual([
        {
            ...loseWeightNode,
            data: {
                ...loseWeightNode.data,
                children: [exerciseNode, onDietNode],
                parents: [],
            },
        },
        {
            ...exerciseNode,
            data: {
                ...exerciseNode.data,
                children: [goToGymNode],
                parents: [loseWeightNode],
            },
        },
        {
            ...onDietNode,
            data: {
                ...onDietNode.data,
                children: [],
                parents: [loseWeightNode],
            },
        },
        {
            ...goToGymNode,
            data: {
                ...goToGymNode.data,
                children: [],
                parents: [exerciseNode],
            },
        },
    ]);
});
