import { storedState } from "./stored-state";

// Whether the sidebar on the widest screens is folded down to its icons.
// Kept on the device.
const collapsed = storedState<boolean>(
  "marvel-timeline:sidebar-collapsed",
  (raw) => raw === "1",
  (value) => (value ? "1" : "0"),
);

export const useSidebarCollapsed = collapsed.use;
