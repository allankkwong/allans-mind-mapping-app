const isMacOS = window.electronAPI.platform === "darwin";

export const modifierKey = isMacOS ? "⌘" : "Ctrl";
