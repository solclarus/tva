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

// A crowded year takes two rows in a lane rather than twice the width.
const ROWS_PER_YEAR = 2;

// A timeline reads left to right, a lane per franchise (or Earth) down the
// page, a run of columns per year (release, or in the story) as wide as its
// busiest lane needs. A lane's works in a year line up in those columns in
// order (release date, or the story's), wrapping to a second row where the
// year is crowded.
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

  // How many works a year holds in its busiest lane: a year is that many
  // columns wide, halved (a lane takes two rows where it's that busy), so a
  // quiet year is narrow and a crowded one wide.
  const yearOf = (w: WorkNode) =>
    mode === "release" ? Math.floor(yearFraction(w.releaseDate)) : timelineYear(w, mode);
  const busiest = (year: number) =>
    Math.max(...lanes.map((lane) => lane.works.filter((w) => yearOf(w) === year).length));
  const columnsIn = (year: number) => Math.max(1, Math.ceil(busiest(year) / ROWS_PER_YEAR));

  // Along x, in canvas pixels: each year a run of columns, and a lane's
  // works in it in order (release date, or the story's), left to right,
  // wrapping to a second row where the year is crowded, so works in one
  // lane and year line up in columns. In release order every year from the
  // first to the last has its place, even one with nothing out.
  const xs = new Map<string, number>();
  const rowOf = new Map<string, number>();
  const years: Array<{ year: number; x: number; width: number }> = [];
  const present = [...new Set(works.map(yearOf))].sort((a, b) => a - b);
  const yearsOf =
    mode === "release" && present.length > 0
      ? Array.from({ length: present.at(-1)! - present[0] + 1 }, (_, i) => present[0] + i)
      : present;
  let x = px.gutter;
  for (const year of yearsOf) {
    const columns = columnsIn(year);
    // Room inside the year on either side, clear of its lines.
    const width = columns * px.column + 2 * px.yearPad;
    years.push({ year, x, width });
    for (const lane of lanes) {
      lane.works
        .filter((w) => yearOf(w) === year)
        .forEach((w, i) => {
          xs.set(w.id, x + px.yearPad + ((i % columns) + 0.5) * px.column);
          rowOf.set(w.id, Math.floor(i / columns));
        });
    }
    x += width;
  }
  const width = x + px.end;

  // Down the page: each lane as many rows as its crowded years wrap to.
  const laneRows = lanes.map(
    (lane) => 1 + Math.max(0, ...lane.works.map((w) => rowOf.get(w.id) ?? 0)),
  );
  const height =
    px.header +
    laneRows.reduce((sum, rows) => sum + rows * px.row, 0) +
    lanes.length * px.laneGap +
    px.end;
  const xAt = (v: number) => (v / width) * 100;
  const yAt = (v: number) => (v / height) * 100;

  const positions = new Map<string, Point>();
  const laneBoxes: TimelineGrid["lanes"] = [];
  let top = px.header;
  lanes.forEach((lane, i) => {
    const rows = laneRows[i];
    // The lane's band, clear of its neighbors' by the gap between them.
    laneBoxes.push({
      key: lane.key,
      top: yAt(top + px.laneGap / 4),
      bottom: yAt(top + rows * px.row + (px.laneGap * 3) / 4),
    });
    for (const work of lane.works) {
      const y = top + px.laneGap / 2 + (rowOf.get(work.id)! + 0.5) * px.row;
      positions.set(work.id, { x: xAt(xs.get(work.id)!), y: yAt(y) });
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
      dated: mode === "release",
    },
  };
}
