export class Queue<T> {
    #queue: LinkedList<T> = new LinkedList();

    enqueue(newValue: T): void {
        const newNode = new LinkedNode<T>(newValue, null);
        this.#queue.append(newNode);
    }

    /**
     * The function does the following:
     * 1. Removes the first item from the queue; AND
     * 2. Returns that item to the user
     * @returns The first item in the queue (now removed from queue)
     */
    dequeue(): T {
        if (this.isEmpty()) {
            throw new Error("Cannot deque items from an empty queue.");
        }
        return this.#queue.pop();
    }

    isEmpty(): boolean {
        return this.#queue.isEmpty();
    }
}

class LinkedList<T> {
    #head: LinkedNode<T> | null = null;
    #tail: LinkedNode<T> | null = null;

    append(newNode: LinkedNode<T>): void {
        if (this.isEmpty()) {
            this.#head = newNode;
            this.#tail = newNode;
        } else {
            this.#tail!.next = newNode;
            this.#tail = newNode;
        }
    }

    pop(): T {
        if (this.isEmpty()) {
            throw new Error("Cannot remove items from an empty list.");
        }

        // We can safely assume that this.#head is NOT null
        const returnValue = this.#head!.value;
        const newHead = this.#head!.next;
        this.#head = newHead;

        if (newHead === null) {
            // If there is only 1 item in the list, set tail to null
            this.#tail = null;
        }
        return returnValue;
    }

    isEmpty(): boolean {
        return this.#head === null && this.#tail === null;
    }
}
class LinkedNode<T> {
    value: T;
    next: LinkedNode<T> | null;

    constructor(value: T, next: LinkedNode<T> | null) {
        this.value = value;
        this.next = next;
    }
}
