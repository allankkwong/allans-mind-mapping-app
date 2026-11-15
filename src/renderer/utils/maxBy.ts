export function maxBy<T>(arr: T[], fn: (element: T) => number): T {
    if (arr.length === 0) {
        throw new Error("ERROR: arr cannot be empty");
    }

    let maxItem = arr[0];
    for (let i = 1; i < arr.length; i++) {
        if (fn(arr[i]) > fn(arr[i - 1])) {
            maxItem = arr[i];
        }
    }
    return maxItem;
}
