import { EPISODES } from "@/data/episodes";
import { releaseYear, type WorkNode } from "@/data/works";

import { GROUPS, groupKeyOf, isWorkVisible, type Grouping } from "./groups";
import {
  TIMELINE_METRICS,
  type GraphLayout,
  type Metrics,
  type Point,
  type TimelineGrid,
  type ViewMode,
} from "./metrics";
import type { WorkGraph } from "./relations";

// The year a timeline places a work at: its release year, or for the
// chronology its in-story year when known.
export function timelineYear(work: WorkNode, mode: Exclude<ViewMode, "recommended">): number {
  const released = Number(releaseYear(work));
  return mode === "release" ? released : (work.setYear ?? released);
}

// A string that sorts works the way a timeline places them: release date,
// or in-story year then chronology order.
export function timelineSortKey(work: WorkNode, mode: Exclude<ViewMode, "recommended">): string {
  if (mode === "release") return work.releaseDate;
  const order = String(Math.round(work.chronologyOrder * 1000)).padStart(9, "0");
  return `${timelineYear(work, mode)}|${order}`;
}

// Where in the year a work falls, as a fraction of it (0 on 1 January):
// a date known only to the month sits at the month's start, one known only
// to the year at the year's start.
function yearFraction(date: string): number {
  const [year, month = 1, day = 1] = date.split("-").map(Number);
  const start = Date.UTC(year, 0, 1);
  const end = Date.UTC(year + 1, 0, 1);
  return year + (Date.UTC(year, month - 1, day) - start) / (end - start);
}

// When a work began and ended on screen, as fractions of a year: a film on
// its release day; a series from its first episode to its last.
function airing(work: WorkNode): { from: number; to: number } {
  const from = yearFraction(work.releaseDate);
  const episodes = EPISODES[work.id];
  const last = episodes?.findLast((e) => e.date)?.date;
  return { from, to: last ? Math.max(from, yearFraction(last)) : from };
}

// A crowded year takes two rows in a lane rather than twice the width.
const ROWS_PER_YEAR = 2;

// A timeline reads left to right, a lane per franchise (or Earth) down the
// page. Release order is a calendar to scale: each work at its date, a
// series drawn on from its first episode to its last; works that would
// touch in a lane step down a row within it. In-story dates are known only
// to the year, so the chronology gives each year with works a column as
// wide as its busiest lane needs, and lines a lane's works up in it in
// story order.
export function computeTimelineLayout(
  mode: Exclude<ViewMode, "recommended">,
  grouping: Grouping,
  graph: WorkGraph,
  m: Metrics = TIMELINE_METRICS.poster,
): GraphLayout {
  const px = m.timeline;
  const works = graph.works
    .filter((w) => isWorkVisible(w, grouping))
    .sort((a, b) => timelineSortKey(a, mode).localeCompare(timelineSortKey(b, mode)));
  const lanes = GROUPS[grouping.by]
    .map((group) => ({
      key: group.key,
      works: works.filter((w) => groupKeyOf(w, grouping.by) === group.key),
    }))
    .filter((lane) => lane.works.length > 0);
  const half = m.node.width / 2;

  // How many works a year holds in its busiest lane: a year is that many
  // columns wide, halved (a lane takes two rows where it's that busy), so a
  // quiet year is narrow and a crowded one wide.
  const yearOf = (w: WorkNode) =>
    mode === "release" ? Math.floor(airing(w).from) : timelineYear(w, mode);
  const busiest = (year: number) =>
    Math.max(...lanes.map((lane) => lane.works.filter((w) => yearOf(w) === year).length));
  const columnsIn = (year: number) => Math.max(1, Math.ceil(busiest(year) / ROWS_PER_YEAR));

  // Along x, in canvas pixels: where each work sits, and how far its run
  // (a series' airing) reaches.
  const xs = new Map<string, { x: number; end: number }>();
  const rowOf = new Map<string, number>();
  const years: Array<{ year: number; x: number; width: number }> = [];
  let x = px.gutter;
  if (mode === "release") {
    // To scale within each year: a work at its date in its year's width.
    const spans = new Map(works.map((w) => [w.id, airing(w)]));
    const first = Math.floor(Math.min(...[...spans.values()].map((s) => s.from)));
    const last = Math.floor(Math.max(...[...spans.values()].map((s) => s.to)));
    for (let year = first; year <= last; year++) {
      const width = columnsIn(year) * px.column;
      years.push({ year, x, width });
      x += width;
    }
    const at = (fraction: number) => {
      const year = years.find((y) => y.year === Math.floor(fraction)) ?? years.at(-1)!;
      return year.x + half + Math.min(1, fraction - year.year) * (year.width - 2 * half);
    };
    for (const [id, span] of spans) xs.set(id, { x: at(span.from), end: at(span.to) });
  } else {
    // A lane's works in a year in story order, left to right, wrapping to a
    // second row where the year is crowded.
    const yearsOf = [...new Set(works.map(yearOf))].sort((a, b) => a - b);
    for (const year of yearsOf) {
      const columns = columnsIn(year);
      years.push({ year, x, width: columns * px.column });
      for (const lane of lanes) {
        lane.works
          .filter((w) => yearOf(w) === year)
          .forEach((w, i) => {
            const at = x + ((i % columns) + 0.5) * px.column;
            xs.set(w.id, { x: at, end: at });
            rowOf.set(w.id, Math.floor(i / columns));
          });
      }
      x += columns * px.column;
    }
  }
  const width = x + px.end;

  // Down the page: in release order each lane as many rows as its works
  // need so none touch, each work in the first row with room for it (and
  // its run); in the story's, the rows its crowded years wrap to.
  const laneRows = lanes.map((lane) => {
    if (mode !== "release") return 1 + Math.max(0, ...lane.works.map((w) => rowOf.get(w.id) ?? 0));
    const ends: number[] = [];
    for (const work of lane.works) {
      const { x, end } = xs.get(work.id)!;
      let row = ends.findIndex((reach) => reach + px.gap <= x - half);
      if (row === -1) row = ends.push(0) - 1;
      ends[row] = Math.max(x, end) + half;
      rowOf.set(work.id, row);
    }
    return Math.max(1, ends.length);
  });
  const height =
    px.header +
    laneRows.reduce((sum, rows) => sum + rows * px.row, 0) +
    lanes.length * px.laneGap +
    px.end;
  const xAt = (v: number) => (v / width) * 100;
  const yAt = (v: number) => (v / height) * 100;

  const positions = new Map<string, Point>();
  const runs: TimelineGrid["runs"] = [];
  const laneBoxes: TimelineGrid["lanes"] = [];
  let top = px.header;
  lanes.forEach((lane, i) => {
    const rows = laneRows[i];
    laneBoxes.push({ key: lane.key, top: yAt(top), bottom: yAt(top + rows * px.row + px.laneGap) });
    for (const work of lane.works) {
      const { x, end } = xs.get(work.id)!;
      const y = top + px.laneGap / 2 + (rowOf.get(work.id)! + 0.5) * px.row;
      positions.set(work.id, { x: xAt(x), y: yAt(y) });
      // A series' run along the foot of its poster, from its first episode.
      if (end > x)
        runs.push({
          id: work.id,
          left: xAt(x - half),
          right: xAt(Math.max(end, x + half)),
          y: yAt(y + m.node.height / 2 + 12),
        });
    }
    top += rows * px.row + px.laneGap;
  });

  return {
    metrics: m,
    positions,
    totalLanes: years.length,
    rowCount: laneRows.reduce((a, b) => a + b, 0),
    size: { width, height },
    timeline: {
      by: grouping.by,
      lanes: laneBoxes,
      years: years.map((y) => ({ year: y.year, x: xAt(y.x), width: xAt(y.width) })),
      runs,
      dated: mode === "release",
    },
  };
}
