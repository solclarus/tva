import {
  EARTH_META,
  earthsOf,
  FRANCHISE_META,
  type EarthId,
  type Franchise,
  type WorkNode,
  WORKS,
} from "@/data/works";

// What the map's bands (lanes or rows) and the legend's toggles are split by.
// By Earth, a work sits in its home Earth's band.
export type GroupBy = "franchise" | "earth";

export interface Grouping {
  by: GroupBy;
  visible: Set<string>;
  // The MCU phases shown; unset, every one.
  phases?: ReadonlySet<number>;
}

export interface GroupMeta {
  key: string;
  label: string;
  colorClass: string;
  // Each group's works sit in an outlined card, set apart from the MCU
  // phases' filled ones.
  cardClass: string;
}

// The MCU first, then the others by how closely they meet it: the
// Defenders (on into Daredevil: Born Again) and Marvel Television's
// tie-ins, Fox's X-Men (Deadpool & Wolverine), the earlier Spider-Men (No
// Way Home), Sony's (Venom crosses over), the Spider-Verse; the legacy
// films, which meet it least, last.
export const FRANCHISE_ORDER: Franchise[] = [
  "mcu",
  "defenders",
  "marvel-tv",
  "x-men",
  "spider-man-legacy",
  "ssu",
  "spider-verse",
  "legacy",
];
// Starts from 616, the Sacred Timeline, then goes outward by how directly
// each Earth meets it: its variants, Earths that cross into it, Earths
// reached only through those.
// Earths 838, 65, and 42 are left out: no work is set there, they're only
// crossed into.
const EARTH_ORDER: EarthId[] = [
  "616",
  "multiverse", // What If's variants of the Sacred Timeline
  "89521", // What If's zombie world, home of Marvel Zombies
  "828", // meets 616 in Avengers: Doomsday
  "10005", // Deadpool & Wolverine
  "86445", // an alternate 616 (Your Friendly Neighborhood Spider-Man)
  "96283", // No Way Home
  "120703", // No Way Home
  "688", // Venom sequels' 616 visits
  "1610", // via Earth-688 in Across the Spider-Verse
  "26320", // via Deadpool & Wolverine's Void
  "701306",
  "121698",
];

export const GROUPS: Record<GroupBy, GroupMeta[]> = {
  franchise: FRANCHISE_ORDER.map((key) => ({ key, ...FRANCHISE_META[key] })),
  earth: EARTH_ORDER.map((key) => ({ key, ...EARTH_META[key] })),
};

// The works open on everything: every franchise, or every Earth. The
// filter narrows them.
export const DEFAULT_VISIBLE_GROUPS: Record<GroupBy, string[]> = {
  franchise: [...FRANCHISE_ORDER],
  earth: [...EARTH_ORDER],
};

// The band MCU phase backgrounds are drawn around.
export const PHASE_GROUP: Record<GroupBy, string> = { franchise: "mcu", earth: "616" };

export function groupKeyOf(work: WorkNode, by: GroupBy): string {
  return by === "franchise" ? work.franchise : earthsOf(work)[0];
}

export function isGroupKey(by: GroupBy, key: string): boolean {
  return GROUPS[by].some((group) => group.key === key);
}

export function visibleGroups(grouping: Grouping): GroupMeta[] {
  return GROUPS[grouping.by].filter((group) => grouping.visible.has(group.key));
}

// A work's MCU phase, for the list and the phase filter. The MCU's works
// with none of their own (the One-Shots) go in the phase running when they
// came out, so the MCU reads phase by phase with nothing of its own between.
const PHASED = WORKS.filter((w) => w.franchise === "mcu" && w.phase !== undefined).sort((a, b) =>
  a.releaseDate.localeCompare(b.releaseDate),
);
export function listPhaseOf(work: WorkNode): number | undefined {
  if (work.phase !== undefined || work.franchise !== "mcu") return work.phase;
  return PHASED.filter((w) => w.releaseDate <= work.releaseDate).at(-1)?.phase;
}

// Every MCU phase, in order.
export const PHASES = [...new Set(PHASED.map((w) => w.phase!))].sort((a, b) => a - b);

export function isWorkVisible(work: WorkNode, grouping: Grouping): boolean {
  if (!grouping.visible.has(groupKeyOf(work, grouping.by))) return false;
  const phase = grouping.phases && listPhaseOf(work);
  return phase === undefined || !grouping.phases || grouping.phases.has(phase);
}

// Switching what to group by keeps the same works on screen: the new
// visible groups are those of the works visible now.
export function regroup(grouping: Grouping, by: GroupBy, works: WorkNode[]): Grouping {
  if (grouping.by === by) return grouping;
  const visible = new Set(
    works.filter((w) => isWorkVisible(w, grouping)).map((w) => groupKeyOf(w, by)),
  );
  return {
    by,
    visible: visible.size > 0 ? visible : new Set(DEFAULT_VISIBLE_GROUPS[by]),
    phases: grouping.phases,
  };
}
