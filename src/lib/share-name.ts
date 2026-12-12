import { storedState } from "./stored-state";

// The name the viewer shares their progress under (Settings), shown on the
// picture's heading; none, and it says Your watching. Kept on the device.
const name = storedState<string>(
  "marvel-timeline:share-name",
  (raw) => (raw ?? "").slice(0, 24),
  (value) => value.trim().slice(0, 24),
);

export const useShareName = name.use;
export const shareName = name.get;
