import { expect, test } from "vitest";
import { addAdjacentNodesToDataObj } from "./addAdjacentNodesToDataObj";

test("addAdjacentNodesToDataObj", () => {
    const node1 = {
        id: "1",
        data: {
            label: "lose weight",
            currentState: "UNRESOLVED",
        },
        position: {
            x: 111,
            y: 0,
        },
        targetPosition: "top",
        sourcePosition: "bottom",
        style: {
            color: "black",
            backgroundColor: "yellow",
        },
        measured: {
            width: 150,
            height: 40,
        },
    };
    const node2 = {
        id: "2",
        data: {
            label: "exercise",
            currentState: "RESOLVED",
        },
        position: {
            x: 222,
            y: 86,
        },
        targetPosition: "top",
        sourcePosition: "bottom",
        style: {
            color: "black",
            backgroundColor: "green",
        },
        measured: {
            width: 150,
            height: 40,
        },
    };
    const node3 = {
        id: "3",
        data: {
            label: "on diet",
            currentState: "LATER",
        },
        position: {
            x: 0,
            y: 86,
        },
        targetPosition: "top",
        sourcePosition: "bottom",
        style: {
            color: "black",
            backgroundColor: "red",
        },
        measured: {
            width: 150,
            height: 40,
        },
    };
    const nodes = [node1, node2, node3];

    const edge1 = {
        id: "1",
        source: "1",
        target: "2",
        type: "default",
        animated: true,
    };
    const edge2 = {
        id: "2",
        source: "1",
        target: "3",
        type: "default",
        animated: true,
    };
    const edges = [edge1, edge2];
    expect(addAdjacentNodesToDataObj(nodes, edges)).toStrictEqual({
        "1": node1,
        "2": node2,
        "3": node3,
    });
});
