export enum SearchStatus {
    // In searching mode: matches search keyword, not ACTIVE
    MATCH = "MATCH",

    // In searching mode: doesn't match search keyword
    UNMATCH = "UNMATCH",

    // In searching mode:
    // 1. user hover mouse on search results
    // 2. user uses keyboard arrow to "select" search results
    // 3. user hover mouse on a matched node
    ACTIVE = "ACTIVE",

    // not in searching mode
    NONE = "NONE",
}
