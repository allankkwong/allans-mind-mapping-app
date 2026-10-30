export class Stack<T> {
    #stack: T[] = [];

    push(newValue: T): void {
        this.#stack.push(newValue);
    }

    pop(): T {
        if (this.isEmpty()) {
            throw new Error("Cannot remove items from an empty stack.");
        }
        return this.#stack.pop() as T;
    }

    isEmpty(): boolean {
        return this.#stack.length === 0;
    }

    clear(): void {
        this.#stack.length = 0;
    }
}
