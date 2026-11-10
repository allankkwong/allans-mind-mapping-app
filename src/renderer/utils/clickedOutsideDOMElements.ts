/**
 * Checks whether a MouseEvent happened outside ALL specified DOM elements or not
 * @param e MouseEvent object
 * @param elements one or more DOM elements
 * @returns true if the MouseEvent happened outside ALL specified DOM elements or not; false otherwise
 */
export function clickedOutsideDOMElements(e: MouseEvent, ...elements: Element[]): boolean {
    function helper(e: MouseEvent, element: Element): boolean {
        const coords = element.getBoundingClientRect();

        const onTarget: boolean =
            e.clientX > coords.left && e.clientX < coords.right && e.clientY > coords.top && e.clientY < coords.bottom;
        return !onTarget;
    }
    return elements.every((element) => helper(e, element));
}
