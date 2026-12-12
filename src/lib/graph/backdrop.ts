import { WORKS } from "@/data/works";

import { GROUPS, groupKeyOf, PHASE_GROUP, visibleGroups, type Grouping } from "./groups";
import { canvasSize, type GraphLayout, type Point, type ViewMode } from "./metrics";
import { sagaOf, WORK_BY_ID, type Saga } from "./relations";

// Phases stack without overlapping, so one tint serves them all; their
// borders and labels tell them apart. The hologram's cyan, faint, in
// globals.css.
const PHASE_COLOR = { color: "var(--phase-fill)", borderColor: "var(--phase-border)" };

// One outlined card per franchise or Earth, hugging its works like the
// phase bands do. Timelines mix the groups within each year, so they have
// none; a mark under each poster tells the groups apart there.
export function computeGroupCards(
  mode: ViewMode,
  layout: GraphLayout,
  grouping: Grouping,
  sagaBands: ReturnType<typeof computeSagaBands> = [],
) {
  if (mode !== "recommended") return [];
  const { width, height } = canvasSize(layout);
  const { node, cardPad } = layout.metrics;
  const padX = ((node.width / 2 + cardPad) / width) * 100;
  const padY = ((node.height / 2 + cardPad) / height) * 100;

  return visibleGroups(grouping).flatMap((group) => {
    const points = WORKS.filter((w) => groupKeyOf(w, grouping.by) === group.key)
      .map((w) => layout.positions.get(w.id))
      .filter((pos) => pos !== undefined);
    if (points.length === 0) return [];
    const xs = points.map((pos) => pos.x);
    const ys = points.map((pos) => pos.y);
    let left = Math.min(...xs) - padX;
    let top = Math.min(...ys) - padY;
    let right = Math.max(...xs) + padX;
    let bottom = Math.max(...ys) + padY;
    // The card holding the phases also wraps their saga frames.
    if (mode === "recommended" && group.key === PHASE_GROUP[grouping.by]) {
      const sideX = (cardPad / width) * 100;
      const sideY = (cardPad / height) * 100;
      for (const saga of sagaBands) {
        left = Math.min(left, saga.left - sideX);
        right = Math.max(right, saga.left + saga.width + sideX);
        top = Math.min(top, saga.top - sideY);
        bottom = Math.max(bottom, saga.top + saga.height + sideY);
      }
    }
    return [
      {
        ...group,
        left,
        top,
        width: right - left,
        height: bottom - top,
        // One work wide: its label centers instead of sitting top-left.
        singleColumn: Math.max(...xs) - Math.min(...xs) < 1e-6,
      },
    ];
  });
}

export function groupCardAt<T extends { left: number; top: number; width: number; height: number }>(
  cards: T[],
  point: Point,
): T | undefined {
  return cards.find(
    (card) =>
      point.x >= card.left &&
      point.x <= card.left + card.width &&
      point.y >= card.top &&
      point.y <= card.top + card.height,
  );
}

export function computePhaseBands(mode: ViewMode, layout: GraphLayout, grouping: Grouping) {
  if (mode !== "recommended") return [];
  const { width, height } = canvasSize(layout);
  const { node, cardPad } = layout.metrics;
  const padX = ((node.width / 2 + cardPad) / width) * 100;
  const padY = ((node.height / 2 + cardPad) / height) * 100;
  const byPhase = new Map<number, { minY: number; maxY: number; minX: number; maxX: number }>();
  for (const work of WORKS) {
    if (work.phase === undefined || groupKeyOf(work, grouping.by) !== PHASE_GROUP[grouping.by]) {
      continue;
    }
    const pos = layout.positions.get(work.id);
    if (!pos) continue;
    const entry = byPhase.get(work.phase);
    if (!entry) {
      byPhase.set(work.phase, { minY: pos.y, maxY: pos.y, minX: pos.x, maxX: pos.x });
    } else {
      entry.minY = Math.min(entry.minY, pos.y);
      entry.maxY = Math.max(entry.maxY, pos.y);
      entry.minX = Math.min(entry.minX, pos.x);
      entry.maxX = Math.max(entry.maxX, pos.x);
    }
  }
  // Each band hugs its own works' posters, so a filtered phase shrinks with
  // them rather than reaching to the next one.
  return [...byPhase.entries()]
    .sort(([a], [b]) => a - b)
    .map(([phase, entry]) => ({
      phase,
      saga: sagaOf(phase),
      top: entry.minY - padY,
      height: entry.maxY - entry.minY + 2 * padY,
      left: entry.minX - padX,
      width: entry.maxX - entry.minX + 2 * padX,
      singleColumn: entry.maxX - entry.minX < 1e-6,
      ...PHASE_COLOR,
    }));
}

// One frame per saga around its phase bands, a card padding out; sagas are
// kept apart by an empty row (see `buildSteps`).
export function computeSagaBands(
  layout: GraphLayout,
  phaseBands: ReturnType<typeof computePhaseBands>,
) {
  const { width, height } = canvasSize(layout);
  const padX = (layout.metrics.cardPad / width) * 100;
  const padY = (layout.metrics.cardPad / height) * 100;
  const bySaga = new Map<Saga, typeof phaseBands>();
  for (const band of phaseBands) {
    if (!bySaga.has(band.saga)) bySaga.set(band.saga, []);
    bySaga.get(band.saga)!.push(band);
  }
  return [...bySaga.entries()].map(([saga, bands]) => {
    const left = Math.min(...bands.map((b) => b.left)) - padX;
    const top = Math.min(...bands.map((b) => b.top)) - padY;
    const right = Math.max(...bands.map((b) => b.left + b.width)) + padX;
    const bottom = Math.max(...bands.map((b) => b.top + b.height)) + padY;
    return { saga, left, top, width: right - left, height: bottom - top };
  });
}

// Behind a timeline: its lanes (every other one a shade lighter), a line
// at each year's start (stronger at a decade), each series' run on screen,
// and, in release order, where today falls.
export function computeTimelineBackdrop(layout: GraphLayout, today = new Date()) {
  const grid = layout.timeline;
  if (!grid) return null;
  let todayMark: { x: number } | null = null;
  const year = grid.dated ? grid.years.find((y) => y.year === today.getFullYear()) : undefined;
  if (year) {
    const start = Date.UTC(year.year, 0, 1);
    const end = Date.UTC(year.year + 1, 0, 1);
    const fraction =
      (Date.UTC(year.year, today.getMonth(), today.getDate()) - start) / (end - start);
    // Within the year as its works are placed: between its first and last
    // node centers.
    const half = (layout.metrics.node.width / 2 / canvasSize(layout).width) * 100;
    todayMark = { x: year.x + half + fraction * (year.width - 2 * half) };
  }
  const colorOf = (key: string) => GROUPS[grid.by].find((g) => g.key === key)?.colorClass ?? "";
  return {
    lanes: grid.lanes.map((lane) => ({ ...lane, colorClass: colorOf(lane.key) })),
    years: grid.years.map((y) => ({ ...y, decade: y.year % 10 === 0 })),
    runs: grid.runs.map((run) => ({
      ...run,
      colorClass: colorOf(groupKeyOf(WORK_BY_ID.get(run.id)!, grid.by)),
    })),
    today: todayMark,
  };
}
