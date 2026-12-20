import { isCity, type CityId } from "@/data/locations";

import { storedState } from "./stored-state";

// Which scale Places shows: the flat map (all of it, or a city on it close
// up), Earth's places on the globe, or the worlds in space. Held here, not in Places itself, so the screen's
// own controls (the bar, View) can switch it; remembered on the device, and
// named in the address (`scale=new-york`), which comes first.
export type PlacesScale = "map" | CityId | "earth" | "space";

export const isFlat = (value: string | null): value is "map" | CityId =>
  value === "map" || isCity(value);

export const parseScale = (value: string | null): PlacesScale | null =>
  isFlat(value) || value === "space" || value === "earth" ? value : null;

const scale = storedState<PlacesScale>(
  "marvel-timeline:places-scale",
  (raw) =>
    parseScale(new URLSearchParams(window.location.search).get("scale")) ??
    parseScale(raw) ??
    "earth",
  (value) => value,
);

export const usePlacesScale = scale.use;
export const setPlacesScale = scale.set;

// The flat map as the scale's own control opens it: where it's looking, if
// it's shown, else the whole world.
export const flatOf = (value: PlacesScale): "map" | CityId => (isFlat(value) ? value : "map");
