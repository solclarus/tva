import { EARTH_META, type EarthId } from "@/data/works";

// An Earth's color as a value, for a light that takes it (a place's point
// and its rings): Tailwind keeps the color behind each `bg-…` class as a
// variable.
export const earthColor = (earth: EarthId) =>
  EARTH_META[earth].colorClass.replace(/^bg-(.+)$/, "var(--color-$1)");
