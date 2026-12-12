import { EPISODES } from "@/data/episodes";
import { releaseYear, type WorkNode } from "@/data/works";

import { GROUPS, groupKeyOf, isWorkVisible, type Grouping } from "./groups";
import {
  METRICS,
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
  m: Metrics = METRICS.poster,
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

  // Along x, in canvas pixels: where each work sits, and how far its run
  // (a series' airing) reaches.
  const xs = new Map<string, { x: number; end: number }>();
  let years: Array<{ year: number; x: number }> = [];
  let width: number;
  if (mode === "release") {
    const spans = new Map(works.map((w) => [w.id, airing(w)]));
    const first = Math.floor(Math.min(...[...spans.values()].map((s) => s.from)));
    const last = Math.ceil(Math.max(...[...spans.values()].map((s) => s.to + 0.001)));
    const at = (fraction: number) => px.gutter + half + (fraction - first) * px.year;
    for (const [id, span] of spans) xs.set(id, { x: at(span.from), end: at(span.to) });
    years = Array.from({ length: last - first + 1 }, (_, i) => ({
      year: first + i,
      x: at(first + i),
    }));
    width = at(last) + half + px.end;
  } else {
    const yearsOf = [...new Set(works.map((w) => timelineYear(w, mode)))].sort((a, b) => a - b);
    let x = px.gutter;
    for (const year of yearsOf) {
      const busiest = Math.max(
        ...lanes.map((lane) => lane.works.filter((w) => timelineYear(w, mode) === year).length),
      );
      years.push({ year, x });
      for (const lane of lanes) {
        lane.works
          .filter((w) => timelineYear(w, mode) === year)
          .forEach((w, i) => {
            const at = x + (i + 0.5) * px.column;
            xs.set(w.id, { x: at, end: at });
          });
      }
      x += busiest * px.column;
    }
    width = x + px.end;
  }

  // Down the page: each lane as many rows as its works need so none touch,
  // each work in the first row with room for it (and its run).
  const rowOf = new Map<string, number>();
  const laneRows = lanes.map((lane) => {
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
      years: years.map((y) => ({ year: y.year, x: xAt(y.x) })),
      runs,
      // Where a date falls along the calendar (release order only).
      at:
        mode === "release" && years.length > 0
          ? { first: years[0].year, x0: xAt(years[0].x), perYear: xAt(px.year) }
          : null,
    },
  };
}
