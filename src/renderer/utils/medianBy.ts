export function medianBy<T>(arr: T[], fn: (element: T) => number): T {
    if (arr.length === 0) {
        throw new Error("ERROR: arr cannot be empty");
    }

    const sortedParents = arr.toSorted((a, b) => fn(a) - fn(b));
    const medianIndex: number = Math.floor(sortedParents.length / 2);

    return sortedParents[medianIndex];
}
