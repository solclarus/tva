import { storedState } from "./stored-state";

// Which scale Places shows: Earth's places on the globe, or the worlds in
// space. Held here, not in Places itself, so the screen's own controls (the
// bar, View) can switch it; remembered on the device.
export type PlacesScale = "earth" | "space";

const scale = storedState<PlacesScale>(
  "marvel-timeline:places-scale",
  (raw) => (raw === "space" ? "space" : "earth"),
  (value) => value,
);

export const usePlacesScale = scale.use;
export const setPlacesScale = scale.set;
