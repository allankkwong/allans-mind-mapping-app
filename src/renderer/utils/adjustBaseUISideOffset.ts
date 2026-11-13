export function adjustBaseUISideOffset(n: number) {
    // This replicates Base UI's sideOffset default of -5
    // This is necessary since we are overriding Base UI's default positioning behaviour
    //  by setting top and left attributes in style props
    // The reason for overriding Base UI's default positioning behaviour is that
    //  we didn't supply a ContextMenuTrigger in our component, which causes Base UI to
    //  always position the ContextMenu on the top left corner of the viewport
    const SIDE_OFFSET = -5;
    return n + SIDE_OFFSET;
}
