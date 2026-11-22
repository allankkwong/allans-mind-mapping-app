export enum Scope {
    AppQuitAlertDialog = "AppQuitAlertDialog", // AppContainer: isAppQuitAlertDialogOpen
    GraphDeleteAlertDialog = "GraphDeleteAlertDialog",

    LeftSidebar = "LeftSidebar", // LeftSidebarProvider: isLeftSidebarOpen
    NewGraphNameInput = "NewGraphNameInput", // LeftSidebar: isEditingNewGraphTitle
    GraphRenameInput = "GraphRenameInput", // LeftSidebar: renamingExistingGraphId

    SettingsDrawer = "SettingsDrawer", // SettingsDrawer: isSettingsDrawerOpen

    SearchBar = "SearchBar", // TopRightNavBar: isSearching

    NewConnectedNodeLabelInput = "NewConnectedNodeLabelInput", // search store.nodes and store.edges, check whether NodeType.tempNode AND EdgeType.tempEdge exists
    NewIsolatedNodeLabelInput = "NewIsolatedNodeLabelInput", // search store.nodes and store.edges, check whether NodeType.tempNode AND EdgeType.tempEdge doesn't exist

    Graph = "Graph",
}
