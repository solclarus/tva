import { APPEARANCES, BILLING, LEADS } from "@/data/appearances";
import { CHARACTER_BY_ID, type Character, type Team } from "@/data/characters";
import { CROSSINGS, type Crossing } from "@/data/crossings";
import type { EarthId } from "@/data/works";
import { MAPPED } from "@/lib/characters";

// The characters view: each Earth a circle, apart from the others, with
// its characters inside: the MCU's large in the middle, the rest around it.
// Everyone sits only in their own Earth's; those who crossed onto another
// on screen (src/data/crossings.ts) sit on the side facing it, and an
// arrow leads there.

// Icons are placed by their centre, on an even triangular grid: each this
// far from its neighbours every way, wide enough for their names below.
export const ICON = 64;
export const SPACING = 76;
// A face's size on the map, in its pixels: larger the more works they're in.
export const faceOf = (works: number) => Math.round(Math.min(64, 44 + (works - 1) * 3));
// How far inside its circle an icon's centre must sit: its radius and a
// band along the rim, which carries the MCU's team names.
const INSIDE = ICON / 2 + 20;

export interface Circle {
  earth: EarthId;
  x: number;
  y: number;
  r: number;
  // Where its name sits on its edge, in degrees (0 is right, 90 down).
  label: number;
}

// `count` icon centres in a symmetric pattern round (0, 0), every two at
// least SPACING apart: a regular polygon for a few; a centre with one
// ring round it; or a centre and rings of SPACING, 2·SPACING, …, each
// holding a share of the rest in proportion to its circumference, so every
// ring is about as full, each turned half a step from the last. Of these,
// the one with the smallest outer ring. Each starts at the top.
export function ringLayout(count: number): { x: number; y: number }[] {
  if (count === 0) return [];
  if (count === 1) return [{ x: 0, y: 0 }];
  const ring = (n: number, r: number, turn = 0) =>
    Array.from({ length: n }, (_, i) => {
      const a = -Math.PI / 2 + ((i + turn) * 2 * Math.PI) / n;
      return { x: Math.cos(a) * r, y: Math.sin(a) * r };
    });
  // The radius at which `n` points round a ring are SPACING apart.
  const fit = (n: number) => (n < 2 ? 0 : SPACING / (2 * Math.sin(Math.PI / n)));
  const options: { x: number; y: number }[][] = [];
  if (count <= 5) options.push(ring(count, fit(count)));
  options.push([{ x: 0, y: 0 }, ...ring(count - 1, Math.max(SPACING, fit(count - 1)))]);
  // Rings k = 1, 2, … hold up to ⌊2πk⌋, about SPACING apart.
  const capacity = (k: number) => Math.floor(2 * Math.PI * k);
  let rings = 2;
  while (
    1 + Array.from({ length: rings }, (_, i) => capacity(i + 1)).reduce((a, b) => a + b) <
    count
  ) {
    rings++;
  }
  const weights = Array.from({ length: rings }, (_, i) => i + 1);
  const total = weights.reduce((a, b) => a + b);
  const counts = weights.map((k) => Math.min(capacity(k), Math.floor(((count - 1) * k) / total)));
  // What rounding left over, to the outer rings first where there's room.
  for (let left = count - 1 - counts.reduce((a, b) => a + b), k = rings - 1; left > 0;) {
    if (counts[k] < capacity(k + 1)) {
      counts[k]++;
      left--;
    }
    k = k === 0 ? rings - 1 : k - 1;
  }
  options.push([
    { x: 0, y: 0 },
    ...counts.flatMap((n, i) => ring(n, Math.max((i + 1) * SPACING, fit(n)), i % 2 ? 0.5 : 0)),
  ]);
  const outer = (points: { x: number; y: number }[]) =>
    Math.max(...points.map((p) => Math.hypot(p.x, p.y)));
  return options.sort((p, q) => outer(p) - outer(q))[0];
}

// The pattern for an Earth's people: one alone sits in the middle; more
// leave the middle to the Earth's name and sit round it, the first ring
// far enough out for the name to fit between them.
export const HUB = SPACING * 1.3;
export function hollowLayout(count: number): { x: number; y: number }[] {
  if (count <= 1) return ringLayout(count);
  if (count <= 7) {
    const r = Math.max(HUB, SPACING / (2 * Math.sin(Math.PI / count)));
    return Array.from({ length: count }, (_, i) => {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / count;
      return { x: Math.cos(a) * r, y: Math.sin(a) * r };
    });
  }
  // Rings round a middle with the middle left out, pushed out so the first
  // ring clears the name.
  const points = ringLayout(count + 1).filter((p) => p.x !== 0 || p.y !== 0);
  const push = HUB - SPACING;
  return points.map((p) => {
    const d = Math.hypot(p.x, p.y);
    return { x: p.x * (1 + push / d), y: p.y * (1 + push / d) };
  });
}

// A circle big enough for `count` icons in their pattern (see hollowLayout),
// with room for the icons and the names under the lowest.
function radiusFor(count: number) {
  if (count <= 1) return 64;
  const points = hollowLayout(count);
  return Math.ceil(Math.max(...points.map((p) => Math.hypot(p.x, p.y))) + INSIDE + 22);
}

// Where each Earth goes round the MCU's, by direction (degrees, 0 right,
// 90 down): Fox's X-Men and the TVA up on the left, the Spider-Verse up on
// the right, then the other Spider-Men's Earths down the right side, the
// Fantastic Fours, Blade's and Daredevil's below, Sony's and the zombies'
// and the Illuminati's up the left. A new Earth needs a direction here; a
// test checks every Earth the works are set on has one.
const DIRECTIONS: [EarthId, number, EarthId?][] = [
  ["10005", -135],
  ["tva", -98],
  // The Spider-Verse: Miles' Earth, and round it, away from the MCU's, the
  // Earths its spider-people come from, in an order that keeps each thread
  // to Miguel's (928) clear of the Earths between; a test checks that.
  ["1610", -58],
  ["928", -70, "1610"],
  ["65", -105, "1610"],
  ["42", -10, "1610"],
  ["90214", -40, "1610"],
  ["14512", 15, "1610"],
  ["616B", -125, "1610"],
  ["8311", -20, "1610"],
  ["138", -48, "1610"],
  ["50101", -55, "1610"],
  ["96283", -18],
  ["86445", 6],
  ["120703", 30],
  ["828", 56],
  ["121698", 80],
  ["701306", 104],
  ["26320", 128],
  ["688", 150],
  ["89521", 174],
  ["838", 200],
  ["1218", 225],
];

const GAP = 40;

interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}
const labelBox = (c: Circle): Box => {
  const at = labelAnchor(c);
  return {
    left: at.x - LABEL.width / 2,
    right: at.x + LABEL.width / 2,
    top: at.y - LABEL.height / 2,
    bottom: at.y + LABEL.height / 2,
  };
};

// The MCU's circle fixed in the middle, sized for its people, and the
// others round it, sized for theirs, settled like a physical system:
// starting each in its direction from the MCU's (or the Earth it gathers
// round), every step a spring pulls each toward just touching that one,
// while circles and names that overlap push apart; a few hundred steps
// leave them evenly round it, neither crowded nor strung out. A last pass
// clears any overlap left. Names face out from the circle each gathers
// round. Then all is moved so the diagram, names and all, starts at the
// canvas's corner.
function layOut(): { circles: Circle[]; canvas: { width: number; height: number } } {
  const count = (earth: EarthId) => MAPPED.filter((c) => c.earth === earth).length;
  const mcu: Circle = { earth: "616", x: 0, y: 0, r: radiusFor(count("616")), label: 90 };
  const circles: Circle[] = [mcu];
  const parentOf = new Map<EarthId, Circle>();
  for (const [earth, angle, around = "616"] of DIRECTIONS) {
    const parent = circles.find((c) => c.earth === around)!;
    const r = radiusFor(count(earth));
    const a = (angle * Math.PI) / 180;
    const d = parent.r + r + GAP * 4;
    circles.push({
      earth,
      x: parent.x + Math.cos(a) * d,
      y: parent.y + Math.sin(a) * d,
      r,
      label: angle,
    });
    parentOf.set(earth, parent);
  }
  // Names face out from the circle each gathers round.
  const face = () => {
    for (const c of circles) {
      const parent = parentOf.get(c.earth);
      if (parent) c.label = (Math.atan2(c.y - parent.y, c.x - parent.x) * 180) / Math.PI;
    }
  };
  // A name as a round body, for pushing.
  const labelBody = (c: Circle) => ({ ...labelAnchor(c), r: LABEL.height });
  const push = (strength: number) => {
    let moved = false;
    const bodies = circles.flatMap((c) => [
      { owner: c, at: c as { x: number; y: number; r: number } },
      { owner: c, at: labelBody(c) },
    ]);
    for (const [i, a] of bodies.entries()) {
      for (const b of bodies.slice(i + 1)) {
        if (a.owner === b.owner) continue;
        const dx = b.at.x - a.at.x;
        const dy = b.at.y - a.at.y;
        const d = Math.hypot(dx, dy) || 1;
        const need = a.at.r + b.at.r + GAP;
        if (d >= need) continue;
        moved = true;
        const shove = ((need - d) / d) * strength;
        // The MCU's stays put; the other takes it all.
        const shareA = a.owner === mcu ? 0 : b.owner === mcu ? 1 : 0.5;
        a.owner.x -= dx * shove * shareA;
        a.owner.y -= dy * shove * shareA;
        b.owner.x += dx * shove * (1 - shareA);
        b.owner.y += dy * shove * (1 - shareA);
      }
    }
    return moved;
  };
  for (let step = 0; step < 400; step++) {
    face();
    // Springs: toward just touching the circle each gathers round.
    for (const c of circles) {
      const parent = parentOf.get(c.earth);
      if (!parent) continue;
      const dx = c.x - parent.x;
      const dy = c.y - parent.y;
      const d = Math.hypot(dx, dy) || 1;
      const rest = parent.r + c.r + GAP;
      const pull = ((d - rest) / d) * 0.08;
      c.x -= dx * pull;
      c.y -= dy * pull;
    }
    push(0.25);
  }
  for (let step = 0; step < 400; step++) {
    face();
    if (!push(0.5)) break;
  }
  face();
  placeLabels(circles);
  const boxes = circles.flatMap((c) => [
    { left: c.x - c.r, right: c.x + c.r, top: c.y - c.r, bottom: c.y + c.r },
    labelBox(c),
  ]);
  const margin = 24;
  const left = Math.min(...boxes.map((b) => b.left)) - margin;
  const top = Math.min(...boxes.map((b) => b.top)) - margin;
  const right = Math.max(...boxes.map((b) => b.right)) + margin;
  const bottom = Math.max(...boxes.map((b) => b.bottom)) + margin;
  return {
    circles: circles.map((c) => ({ ...c, x: Math.round(c.x - left), y: Math.round(c.y - top) })),
    canvas: { width: Math.ceil(right - left), height: Math.ceil(bottom - top) },
  };
}

// How much of a box a circle covers, by sampling the box on a grid.
function covered(box: Box, c: { x: number; y: number; r: number }) {
  let inside = 0;
  for (let i = 0; i <= 8; i++) {
    for (let j = 0; j <= 4; j++) {
      const x = box.left + ((box.right - box.left) * i) / 8;
      const y = box.top + ((box.bottom - box.top) * j) / 4;
      if (Math.hypot(x - c.x, y - c.y) < c.r + 6) inside++;
    }
  }
  return inside / 45;
}

// How much two boxes overlap, as a share of one.
function overlap(a: Box, b: Box) {
  const w = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
  const h = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  return (w * h) / ((a.right - a.left) * (a.bottom - a.top));
}

// Whether the line between two circles' rims runs through a box.
function crossed(box: Box, a: Circle, b: Circle) {
  const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const pad = 4;
  for (let along = a.r; along <= d - b.r; along += 4) {
    const x = a.x + ((b.x - a.x) * along) / d;
    const y = a.y + ((b.y - a.y) * along) / d;
    if (x > box.left - pad && x < box.right + pad && y > box.top - pad && y < box.bottom + pad)
      return true;
  }
  return false;
}

// Turns each Earth's name round its circle, the biggest circles first, to
// where it covers the fewest other circles, names already placed and
// threads between Earths, keeping near its outward direction when that's
// as good.
function placeLabels(circles: Circle[]) {
  const at = (earth: EarthId) => circles.find((c) => c.earth === earth)!;
  const threads = earthThreads().map((thread) => [at(thread.a), at(thread.b)] as const);
  const placed: Box[] = [];
  for (const c of [...circles].sort((a, b) => b.r - a.r)) {
    const outward = c.label;
    let best = { cost: Infinity, label: outward };
    for (let turn = 0; turn < 360; turn += 15) {
      const label = outward + turn;
      const box = labelBox({ ...c, label });
      const away = Math.abs(((turn + 180) % 360) - 180) / 180;
      const cost =
        circles.filter((o) => o !== c).reduce((sum, o) => sum + covered(box, o), 0) * 10 +
        placed.reduce((sum, b) => sum + overlap(box, b), 0) * 20 +
        threads.filter(([a, b]) => crossed(box, a, b)).length * 10 +
        away * 0.5;
      if (cost < best.cost) best = { cost, label };
    }
    c.label = best.label;
    placed.push(labelBox(c));
  }
}

// Where an Earth's name sits: outside its edge, at its circle's label
// angle, its box clear of the circle whichever way it turns.
export const LABEL = { width: 180, height: 34 };
export function labelAnchor(circle: Circle) {
  const a = (circle.label * Math.PI) / 180;
  // Far enough that the box's nearest corner clears the edge.
  const r =
    circle.r +
    12 +
    (LABEL.width / 2) * Math.abs(Math.cos(a)) +
    (LABEL.height / 2) * Math.abs(Math.sin(a));
  return { x: circle.x + Math.cos(a) * r, y: circle.y + Math.sin(a) * r };
}

const LAYOUT = layOut();
export const CIRCLES = LAYOUT.circles;
export const CANVAS = LAYOUT.canvas;
const CIRCLE_BY_EARTH = new Map(CIRCLES.map((c) => [c.earth, c]));

// Which way each corner of the MCU leans in its circle, in degrees: the
// Spider-Man's people right, toward the other Spider-Men's Earths; the
// Guardians up; the streets down on the left; S.H.I.E.L.D. left. The
// Avengers lean nowhere.
const TEAM_DIRECTIONS: Partial<Record<Team, number>> = {
  "spider-man": 0,
  guardians: -90,
  street: 135,
  shield: 180,
  wakanda: 45,
  eternals: -135,
};

// How central a character is: the works they lead (billed first), then how
// high they're billed across the rest (see BILLING), so a lead outranks
// someone in many works for a scene.
function weight(character: Character): number {
  return (LEADS[character.id] ?? 0) * 1000 + (BILLING[character.id] ?? 0);
}

// Who stands out on the diagram: each Earth's lead (the one in its middle)
// and, on the MCU's crowded Earth, the next most central few. The rest
// stay quieter until looked at closely.
const MCU_MAJORS = 6;
export function standouts(): Map<string, "lead" | "major"> {
  const by = new Map<string, "lead" | "major">();
  for (const earth of new Set(MAPPED.map((c) => c.earth))) {
    const ranked = MAPPED.filter((c) => c.earth === earth).sort(
      (a, b) => weight(b) - weight(a) || a.id.localeCompare(b.id),
    );
    ranked.slice(0, earth === "616" ? MCU_MAJORS + 1 : 1).forEach((c, i) => {
      by.set(c.id, i === 0 ? "lead" : "major");
    });
  }
  return by;
}

export interface Placed {
  character: Character;
  // Where they crossed to, if they did: one for each Earth.
  crossings: Crossing[];
  x: number;
  y: number;
}

const distance = (x: number, y: number, c: { x: number; y: number }) =>
  Math.hypot(x - c.x, y - c.y);

// `count` slots over a circle, in their pattern (see hollowLayout) round its
// middle.
export function evenSlots(circle: Circle, count: number): { x: number; y: number }[] {
  return hollowLayout(count).map((p) => ({ x: circle.x + p.x, y: circle.y + p.y }));
}

// How closely two characters' stories run together: of the works the one
// with fewer leads in, the share they lead in together (0 to 1).
const MAIN_WORKS = new Map(
  Object.entries(APPEARANCES).map(([id, { main = [] }]) => [id, new Set(main)]),
);
function together(a: Character, b: Character) {
  const one = MAIN_WORKS.get(a.id) ?? new Set<string>();
  const other = MAIN_WORKS.get(b.id) ?? new Set<string>();
  const fewer = Math.min(one.size, other.size);
  if (fewer === 0) return 0;
  let shared = 0;
  for (const work of one) if (other.has(work)) shared++;
  return shared / fewer;
}
// How far off a seat's neighbours count, and how much sitting by those
// one shares stories with outweighs sitting further in.
const NEAR = SPACING * 1.6;
const PULL = 0.8;

// Places every character with a circle on its slots (see evenSlots). The
// Earth's lead, the top-billed, takes the slot nearest the middle (the
// middle itself when alone). Those who crossed to another Earth go next,
// each taking the free slot nearest the side facing where they went (the
// slots turning about the circle's middle to whichever angle suits them
// best). Then the rest, the most central first (see weight), each taking
// the free slot nearest the middle and nearest those they share stories
// with (see together), and, on the MCU's Earth, leaning further toward
// their team's side the further out they sit.
export function placeCharacters(): Placed[] {
  const crossingsOf = (id: string) => CROSSINGS.filter((c) => c.character === id);
  const placed: Placed[] = [];
  for (const circle of CIRCLES) {
    const here = MAPPED.filter((c) => c.earth === circle.earth);
    const facing = (character: Character) => {
      // Toward the first Earth they went to.
      const target = crossingsOf(character.id)
        .map((c) => CIRCLE_BY_EARTH.get(c.to))
        .find(Boolean);
      if (!target) return null;
      const d = distance(target.x, target.y, circle) || 1;
      return {
        x: circle.x + ((target.x - circle.x) / d) * circle.r,
        y: circle.y + ((target.y - circle.y) / d) * circle.r,
      };
    };
    // The Earth's lead, the top-billed, goes first, nearest the middle,
    // whether they crossed or not: Tobey Maguire's Peter on his, Miles on his.
    const [lead] = [...here].sort((a, b) => weight(b) - weight(a) || a.id.localeCompare(b.id));
    const crossers = here.filter((c) => c !== lead && facing(c));
    const rest = here
      .filter((c) => c !== lead && !facing(c))
      .sort((a, b) => weight(b) - weight(a) || a.id.localeCompare(b.id));
    const slots = evenSlots(circle, here.length);
    const outer = Math.max(1, ...slots.map((s) => distance(s.x, s.y, circle)));
    // How well a slot suits someone who stayed: near the middle, and out
    // toward their team's side.
    const fit = (character: Character, slot: { x: number; y: number }) => {
      const out = distance(slot.x, slot.y, circle) / outer;
      const lean = circle.earth === "616" && character.team && TEAM_DIRECTIONS[character.team];
      if (lean === undefined || lean === false || out === 0) return out;
      const angle = Math.atan2(slot.y - circle.y, slot.x - circle.x);
      let off = Math.abs(angle - (lean * Math.PI) / 180) % (2 * Math.PI);
      if (off > Math.PI) off = 2 * Math.PI - off;
      return out + (off / Math.PI) * out * 0.9;
    };
    const assign = (turned: { x: number; y: number }[]) => {
      const free = [...turned];
      const seats: Placed[] = [];
      let cost = 0;
      const take = (character: Character, score: (s: { x: number; y: number }) => number) => {
        free.sort((p, q) => score(p) - score(q));
        const slot = free.shift()!;
        seats.push({ character, crossings: crossingsOf(character.id), ...slot });
        return slot;
      };
      // Of the slots nearest the middle, the lowest, so the lead's name,
      // under their face, points away from the Earth's name in the middle.
      if (lead) take(lead, (s) => Math.round(distance(s.x, s.y, circle)) - (s.y - circle.y) / 1000);
      for (const character of crossers) {
        const toward = facing(character)!;
        const slot = take(character, (s) => distance(s.x, s.y, toward));
        cost += distance(slot.x, slot.y, toward);
      }
      for (const character of rest) {
        const pull = (s: { x: number; y: number }) =>
          seats.reduce((sum, seat) => {
            const d = distance(s.x, s.y, seat);
            return d >= NEAR ? sum : sum + together(character, seat.character) * (1 - d / NEAR);
          }, 0);
        take(character, (s) => fit(character, s) - PULL * pull(s));
      }
      return { seats, cost };
    };
    const turn = (degrees: number) => {
      const a = (degrees * Math.PI) / 180;
      return slots.map(({ x, y }) => ({
        x: circle.x + (x - circle.x) * Math.cos(a) - (y - circle.y) * Math.sin(a),
        y: circle.y + (x - circle.x) * Math.sin(a) + (y - circle.y) * Math.cos(a),
      }));
    };
    const angles = crossers.length > 0 ? Array.from({ length: 72 }, (_, i) => i * 5) : [0];
    const best = angles
      .map((degrees) => assign(turn(degrees)))
      .reduce((a, b) => (b.cost < a.cost - 0.5 ? b : a));
    placed.push(...best.seats);
  }
  return placed;
}

type Point = { x: number; y: number };

// The arrow from a character to the Earth they crossed to: a straight line
// from the edge of their icon to the edge of that circle.
export function crossingPath(from: Point, to: Circle) {
  const d = distance(from.x, from.y, to) || 1;
  const ux = (to.x - from.x) / d;
  const uy = (to.y - from.y) / d;
  const start = { x: from.x + ux * 26, y: from.y + uy * 26 };
  const end = { x: to.x - ux * (to.r + 6), y: to.y - uy * (to.r + 6) };
  return {
    d: `M ${start.x} ${start.y} L ${end.x} ${end.y}`,
    // Halfway along, for a label.
    middle: { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 },
    end,
  };
}

// A thread between two Earths: everyone who crossed from one onto the
// other, either way, and the works they did it in.
export interface Thread {
  a: EarthId;
  b: EarthId;
  people: string[];
  works: string[];
  // The way most went along it: the Earth at that end.
  toward: EarthId;
}
export function earthThreads(crossings: Crossing[] = CROSSINGS): Thread[] {
  const by = new Map<string, Thread & { ways: Map<EarthId, number> }>();
  for (const crossing of crossings) {
    const from = CHARACTER_BY_ID.get(crossing.character)?.earth;
    if (!from || from === crossing.to) continue;
    const [a, b] = [from, crossing.to].sort() as [EarthId, EarthId];
    const thread = by.get(`${a}|${b}`) ?? {
      a,
      b,
      people: [] as string[],
      works: [] as string[],
      toward: crossing.to,
      ways: new Map<EarthId, number>(),
    };
    if (!thread.people.includes(crossing.character)) thread.people.push(crossing.character);
    if (!thread.works.includes(crossing.work)) thread.works.push(crossing.work);
    thread.ways.set(crossing.to, (thread.ways.get(crossing.to) ?? 0) + 1);
    by.set(`${a}|${b}`, thread);
  }
  return [...by.values()].map(({ ways, ...thread }) => ({
    ...thread,
    toward: [...ways].reduce((most, way) => (way[1] > most[1] ? way : most))[0],
  }));
}

// A thread between two Earths: one straight line of one width from rim to
// rim, flared where it meets each edge so it runs into the circle rather
// than stopping at it. Returns its filled outline, and the line down its
// middle either way, for the pulse to run along from where people left.
export const THREAD_WIDTH = 3;
// How wide the flare is where it meets the rim, in pixels either side, and
// how far along the line it takes to narrow to the line's width.
const FLARE = { wide: 12, long: 18 };
export function threadPath(a: Circle, b: Circle) {
  const d = distance(a.x, a.y, b) || 1;
  const ux = (b.x - a.x) / d;
  const uy = (b.y - a.y) / d;
  const nx = -uy;
  const ny = ux;
  const half = THREAD_WIDTH / 2;
  const rimA = { x: a.x + ux * a.r, y: a.y + uy * a.r };
  const rimB = { x: b.x - ux * b.r, y: b.y - uy * b.r };
  const gap = Math.max(0, d - a.r - b.r);
  const long = Math.min(FLARE.long, gap / 2);
  // Where the flare meets its rim, on the circle, either side of the line.
  const foot = (c: Circle, toward: 1 | -1, side: 1 | -1) => {
    const angle = Math.min(0.35, FLARE.wide / c.r) * side * toward;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const dx = ux * toward;
    const dy = uy * toward;
    return { x: c.x + c.r * (dx * cos - dy * sin), y: c.y + c.r * (dx * sin + dy * cos) };
  };
  const at = (q: { x: number; y: number }, along: number, side: number) => ({
    x: q.x + ux * along + nx * side,
    y: q.y + uy * along + ny * side,
  });
  const p = (q: { x: number; y: number }) => `${q.x} ${q.y}`;
  const bridge = [
    `M ${p(foot(a, 1, 1))}`,
    `Q ${p(at(rimA, 0, half))} ${p(at(rimA, long, half))}`,
    `L ${p(at(rimB, -long, half))}`,
    `Q ${p(at(rimB, 0, half))} ${p(foot(b, -1, -1))}`,
    `L ${p(foot(b, -1, 1))}`,
    `Q ${p(at(rimB, 0, -half))} ${p(at(rimB, -long, -half))}`,
    `L ${p(at(rimA, long, -half))}`,
    `Q ${p(at(rimA, 0, -half))} ${p(foot(a, 1, -1))}`,
    "Z",
  ].join(" ");
  return {
    bridge,
    d: `M ${p(rimA)} L ${p(rimB)}`,
    back: `M ${p(rimB)} L ${p(rimA)}`,
    length: gap,
  };
}
