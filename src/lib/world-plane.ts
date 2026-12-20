import { CITIES, type CityId } from "@/data/locations";

// The world laid flat (Mercator, so a city's shapes stay true however far
// north it is), `WIDTH` units across. It runs from past the north of
// Greenland to past Cape Horn, so no land is cut by its edge; Antarctica,
// which would take a third of the map, is left off. East and west it has
// no edge: it's drawn again either side.
export const WIDTH = 1024;
const NORTH = 84;
export const SOUTH = -60;

const rawY = (lat: number) =>
  (1 - Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) / Math.PI) / 2;
const TOP = rawY(NORTH);
export const HEIGHT = (rawY(SOUTH) - TOP) * WIDTH;

export function project(lat: number, lon: number) {
  const within = Math.max(-85, Math.min(85, lat));
  return { x: ((lon + 180) / 360) * WIDTH, y: (rawY(within) - TOP) * WIDTH };
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

// The rectangle round some points on the plane, with room about them.
export function around(points: ReadonlyArray<{ lat: number; lon: number }>, pad = 0): Rect {
  const at = points.map((p) => project(p.lat, p.lon));
  const left = Math.min(...at.map((p) => p.x));
  const top = Math.min(...at.map((p) => p.y));
  const width = Math.max(...at.map((p) => p.x)) - left;
  const height = Math.max(...at.map((p) => p.y)) - top;
  return {
    x: left - width * pad,
    y: top - height * pad,
    width: width * (1 + pad * 2),
    height: height * (1 + pad * 2),
  };
}

// What a city's close view shows.
export function cityRect(city: CityId): Rect {
  const [west, south, east, north] = CITIES[city].view;
  return around([
    { lat: north, lon: west },
    { lat: south, lon: east },
  ]);
}

// Rings of [lon, lat] as one SVG path on the plane. Land that crosses the
// line where east meets west (Chukotka, Fiji) carries on past the map's
// edge rather than jump back across the whole of it.
export function pathOf(rings: ReadonlyArray<ReadonlyArray<readonly [number, number]>>): string {
  return rings
    .map((ring) => {
      let turn = 0;
      const points = ring.map(([lon, lat], i) => {
        const step = i > 0 ? lon - ring[i - 1][0] : 0;
        if (step > 180) turn -= 360;
        if (step < -180) turn += 360;
        const { x, y } = project(lat, lon + turn);
        return `${x.toFixed(4)} ${y.toFixed(4)}`;
      });
      return `M${points.join("L")}Z`;
    })
    .join("");
}

// The rectangle round rings of "lon,lat lon,lat …" (shores.ts), and their path.
export function shoreOf(rings: readonly string[]) {
  const parsed = rings.map((ring) =>
    ring.split(" ").map((point) => point.split(",").map(Number) as [number, number]),
  );
  const points = parsed.flat().map(([lon, lat]) => ({ lat, lon }));
  return { box: around(points), path: pathOf(parsed) };
}

// Where a place's label may stand about its dot, in the order tried.
const SIDES = [
  "right",
  "left",
  "top",
  "bottom",
  "lower right",
  "upper right",
  "lower left",
  "upper left",
] as const;
export type Side = (typeof SIDES)[number];
const GAP = 12;
// At a corner it stands nearer, the dot being clear of it both ways.
const CORNER = 8;

export function labelOffset(side: Side, width: number, height: number) {
  if (side === "right") return { x: GAP, y: -height / 2 };
  if (side === "left") return { x: -GAP - width, y: -height / 2 };
  if (side === "top") return { x: -width / 2, y: -GAP - height };
  if (side === "bottom") return { x: -width / 2, y: GAP };
  return {
    x: side.endsWith("right") ? CORNER : -CORNER - width,
    y: side.startsWith("lower") ? CORNER : -CORNER - height,
  };
}

interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}
const meet = (a: Box, b: Box) =>
  a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
const within = (a: Box, b: Box) =>
  a.left >= b.left && a.right <= b.right && a.top >= b.top && a.bottom <= b.bottom;
const DOT = 8;

// Gives each label a side where it covers no other label and no dot, one
// inside `bounds` (what's on screen) if it can; null where none is clear.
// In order: the first come first, and the very first always gets one, over
// as few dots as it can. Then, in the same order, a label with a `large`
// form (its works' pictures under its name) takes that where it still
// covers nothing. Everything is in screen pixels.
export interface Labelled {
  x: number;
  y: number;
  width: number;
  height: number;
  large?: { width: number; height: number };
}
export function placeLabels(
  pins: readonly Labelled[],
  bounds?: Box,
): Array<{ side: Side; large: boolean } | null> {
  const dots = pins.map(({ x, y }) => ({
    left: x - DOT,
    right: x + DOT,
    top: y - DOT,
    bottom: y + DOT,
  }));
  const taken: Array<Box | null> = pins.map(() => null);
  const choose = (own: number, width: number, height: number, must: boolean) => {
    const { x, y } = pins[own];
    return SIDES.map((side) => {
      const offset = labelOffset(side, width, height);
      const left = x + offset.x;
      const top = y + offset.y;
      const box = { left, right: left + width, top, bottom: top + height };
      return {
        side,
        box,
        covers: dots.filter((dot, i) => i !== own && meet(dot, box)).length,
        out: bounds && !within(box, bounds) ? 1 : 0,
      };
    })
      .filter(
        ({ box, covers }) =>
          must || (covers === 0 && !taken.some((b, i) => b && i !== own && meet(b, box))),
      )
      .sort((a, b) => a.out - b.out || a.covers - b.covers)[0];
  };
  const placed = pins.map(({ width, height }, own) => {
    const choice = choose(own, width, height, own === 0);
    if (!choice) return null;
    taken[own] = choice.box;
    return { side: choice.side, large: false };
  });
  pins.forEach(({ large }, own) => {
    const choice = large && placed[own] && choose(own, large.width, large.height, false);
    // Pictures half off the screen are no use: a place in sight keeps to
    // its name unless they fit there whole.
    const seen = bounds && within(dots[own], bounds);
    if (!choice || (seen && choice.out)) return;
    taken[own] = choice.box;
    placed[own] = { side: choice.side, large: true };
  });
  return placed;
}
