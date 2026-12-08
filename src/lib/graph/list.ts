import { WORKS, type WorkNode } from "@/data/works";

import {
  groupKeyOf,
  GROUPS,
  isWorkVisible,
  PHASE_GROUP,
  type GroupBy,
  type Grouping,
} from "./groups";
import { timelineSortKey, timelineYear, type ViewMode } from "./layout";
import type { WorkGraph } from "./relations";

export type ListSection =
  | { kind: "group"; by: GroupBy; key: string; works: WorkNode[] }
  | { kind: "decade"; decade: number; works: WorkNode[] };

// Which run of a recommended list a work falls in: its MCU phase, else its
// franchise.
// A work's phase in the list. The MCU's works with none of their own (the
// One-Shots) go in the phase running when they came out, so the MCU reads
// phase by phase with nothing of its own between.
const PHASED = WORKS.filter((w) => w.franchise === "mcu" && w.phase !== undefined).sort((a, b) =>
  a.releaseDate.localeCompare(b.releaseDate),
);
export function listPhaseOf(work: WorkNode): number | undefined {
  if (work.phase !== undefined || work.franchise !== "mcu") return work.phase;
  return PHASED.filter((w) => w.releaseDate <= work.releaseDate).at(-1)?.phase;
}

export const runKey = (work: WorkNode) => {
  const phase = listPhaseOf(work);
  return phase !== undefined ? `phase:${phase}` : `franchise:${work.franchise}`;
};

// The map's works as one list. In recommended order, a section per
// franchise (or Earth, as the filter groups them), the MCU's first; inside
// it the MCU phase by phase, and everything in release order. On the
// timelines, a section per decade in the mode's order.
export function listSections(mode: ViewMode, grouping: Grouping, graph: WorkGraph): ListSection[] {
  const works = graph.works.filter((w) => isWorkVisible(w, grouping));
  if (mode === "recommended") {
    const groups = GROUPS[grouping.by];
    const lead = PHASE_GROUP[grouping.by];
    const franchiseRank = new Map(GROUPS.franchise.map((g, i) => [g.key, i]));
    const order = (w: WorkNode) => [
      listPhaseOf(w) ?? Number.POSITIVE_INFINITY,
      franchiseRank.get(w.franchise) ?? 0,
    ];
    return [...groups.filter((g) => g.key === lead), ...groups.filter((g) => g.key !== lead)]
      .map((group) => ({
        kind: "group" as const,
        by: grouping.by,
        key: group.key,
        works: works
          .filter((w) => groupKeyOf(w, grouping.by) === group.key)
          .sort((a, b) => {
            const [pa, fa] = order(a);
            const [pb, fb] = order(b);
            return pa - pb || fa - fb || a.releaseDate.localeCompare(b.releaseDate);
          }),
      }))
      .filter((section) => section.works.length > 0);
  }

  const sorted = [...works].sort((a, b) =>
    timelineSortKey(a, mode).localeCompare(timelineSortKey(b, mode)),
  );
  const sections: ListSection[] = [];
  for (const work of sorted) {
    const decade = Math.floor(timelineYear(work, mode) / 10) * 10;
    const last = sections.at(-1);
    if (last?.kind === "decade" && last.decade === decade) last.works.push(work);
    else sections.push({ kind: "decade", decade, works: [work] });
  }
  return sections;
}
