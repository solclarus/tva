import type { WorkNode } from "@/data/works";

import { WORK_GRAPHS, type WorkGraph } from "./relations";

// Whether a work is part of a line: it follows the work the line comes from
// and leads to the one it goes to, so its own lines run the same way.
export function partOfLine(graph: WorkGraph): (id: string, from: string, to: string) => boolean {
  const joined = new Set(graph.edges.map((edge) => `${edge.from}>${edge.to}`));
  return (id, from, to) => joined.has(`${from}>${id}`) && joined.has(`${id}>${to}`);
}

interface Leg {
  // The rows it runs between, its ends' own.
  from: number;
  to: number;
  parent: string;
  child: string;
}

// git log --graph–style lanes, laid out so the lines read true at a glance.
// `stepMap` defines which works share a row.
//
// A work sits straight under one it belongs with: in its `thread`'s lane (a
// character's run of films), else under the nearest work it follows.
//
// A line never passes behind a work that isn't part of it (`partOfLine`).
// It runs down its own work's lane where that's clear, turning in just
// above the work it leads to; where something sits in the way, it turns
// out at once and runs down the lane of the work it leads to instead (see
// `turnsEarly`). So a work reached from far above takes a lane clear back
// up to there, a new one if need be: the map grows wider rather than
// harder to read.
//
// The same holds across cards. `placed` are the lanes of the runs laid out
// before this one, each a card's run of its own; `later`, the works of the
// runs still to come, which will find their own way. A line to a work
// already placed that's clear neither way, or to one nothing will place
// (it's laid out apart), keeps its own lane clear under it.
export function assignLanes(
  orderedWorks: WorkNode[],
  stepMap: Map<string, number>,
  graph: WorkGraph = WORK_GRAPHS.all,
  placed: ReadonlyArray<ReadonlyMap<string, number>> = [],
  later: ReadonlySet<string> = new Set(),
): Map<string, number> {
  const lane = new Map<string, number>();
  const idsInScope = new Set(orderedWorks.map((w) => w.id));
  const stepOf = (id: string) => stepMap.get(id) ?? 0;
  const part = partOfLine(graph);
  let laneCount = 0;

  // Every line, of either kind, by its ends.
  const into = new Map<string, string[]>();
  const outOf = new Map<string, string[]>();
  for (const edge of graph.edges) {
    if (!into.has(edge.to)) into.set(edge.to, []);
    into.get(edge.to)!.push(edge.from);
    if (!outOf.has(edge.from)) outOf.set(edge.from, []);
    outOf.get(edge.from)!.push(edge.to);
  }

  // Who sits in each cell (of this run, `own`, or one laid out before),
  // and the runs of line down each lane.
  const own = placed.length;
  const cell = new Map<string, string>();
  const seat = new Map<string, { run: number; lane: number }>();
  placed.forEach((lanes, run) => {
    for (const [id, l] of lanes) {
      cell.set(`${run}:${l}:${stepOf(id)}`, id);
      seat.set(id, { run, lane: l });
    }
  });
  const at = (l: number, step: number, run = own) => cell.get(`${run}:${l}:${step}`);
  const inLane = new Map<number, string[]>();
  const legs = new Map<number, Leg[]>();
  // No work between the two rows in the lane but parts of the line.
  const worksClear = (l: number, leg: Leg, run = own) => {
    for (let step = leg.from + 1; step < leg.to; step++) {
      const id = at(l, step, run);
      if (id && !part(id, leg.parent, leg.child)) return false;
    }
    return true;
  };
  // The cell is empty, and any line through it is one the work is part of.
  const cellFree = (l: number, step: number, id: string) =>
    !at(l, step) &&
    (legs.get(l) ?? []).every(
      (leg) => step <= leg.from || step >= leg.to || part(id, leg.parent, leg.child),
    );

  // The lane each thread is in, while it has works to come: kept for them.
  const laneByThread = new Map<string, number>();
  const lastIndexForThread = new Map<string, number>();
  orderedWorks.forEach((w, i) => {
    if (w.thread) lastIndexForThread.set(w.thread, i);
  });
  const heldByOtherThread = (l: number, thread: string | undefined) =>
    [...laneByThread].some(([held, owned]) => owned === l && held !== thread);

  // Lanes already given to a work in the current row.
  let lanesInRow = new Set<number>();
  let lastSeenStep = Number.NaN;

  orderedWorks.forEach((work, index) => {
    const step = stepOf(work.id);
    if (step !== lastSeenStep) {
      lastSeenStep = step;
      lanesInRow = new Set();
    }

    // The lines into it from works here that skip a row or more: each needs
    // a clear run, down its own lane or down this work's.
    const far = (into.get(work.id) ?? [])
      .filter((p) => seat.has(p) && step - stepOf(p) > 1)
      .map((p): Leg => ({ from: stepOf(p), to: step, parent: p, child: work.id }));
    const ownLaneClear = (leg: Leg) => {
      const { run, lane: l } = seat.get(leg.parent)!;
      return worksClear(l, leg, run);
    };
    const open = (l: number) =>
      !lanesInRow.has(l) &&
      !heldByOtherThread(l, work.thread) &&
      cellFree(l, step, work.id) &&
      far.every((leg) => ownLaneClear(leg) || worksClear(l, leg));

    // Its thread's lane, then the lanes of the works it follows, nearest
    // first.
    const parents = (graph.incoming.get(work.id) ?? [])
      .filter((p) => idsInScope.has(p) && lane.has(p))
      .sort((a, b) => stepOf(b) - stepOf(a) || lane.get(a)! - lane.get(b)!);
    const wanted = [
      ...(work.thread && laneByThread.has(work.thread) ? [laneByThread.get(work.thread)!] : []),
      ...parents.map((p) => lane.get(p)!),
    ];
    let assigned = wanted.find(open);
    // Else the first lane open to it that no line is still to run down:
    // every work in it has led to all it leads to, so their lines stay
    // clear.
    const spent = (l: number) =>
      (inLane.get(l) ?? []).every((above) =>
        (outOf.get(above) ?? []).every((next) => stepOf(next) < step),
      );
    for (let l = 0; assigned === undefined && l < laneCount; l++) {
      if (open(l) && !heldByOtherThread(l, undefined) && spent(l)) assigned = l;
    }
    assigned ??= laneCount++;

    lane.set(work.id, assigned);
    seat.set(work.id, { run: own, lane: assigned });
    lanesInRow.add(assigned);
    cell.set(`${own}:${assigned}:${step}`, work.id);
    if (!inLane.has(assigned)) inLane.set(assigned, []);
    inLane.get(assigned)!.push(work.id);
    const run = (l: number, leg: Leg) => {
      if (!legs.has(l)) legs.set(l, []);
      legs.get(l)!.push(leg);
    };
    for (const leg of far) {
      // Down its own lane, if that's in this run: other runs are done.
      if (!ownLaneClear(leg)) run(assigned, leg);
      else if (seat.get(leg.parent)!.run === own) run(lane.get(leg.parent)!, leg);
    }
    // Its lines out of this run: one to a work already placed runs down
    // that work's lane where that's clear; else, and to a work nothing
    // will place, down its own, kept clear from here on.
    for (const next of outOf.get(work.id) ?? []) {
      if (idsInScope.has(next) || later.has(next) || stepOf(next) - step < 2) continue;
      const leg = { from: step, to: stepOf(next), parent: work.id, child: next };
      const there = seat.get(next);
      if (!there || !worksClear(there.lane, leg, there.run)) run(assigned, leg);
    }
    if (work.thread) {
      if (lastIndexForThread.get(work.thread) === index) laneByThread.delete(work.thread);
      else laneByThread.set(work.thread, assigned);
    }
  });

  return lane;
}

// Moves the busiest lane (or `preferredId`'s) to the center and alternates
// the rest left/right.
export function centerMainLane(
  laneMap: Map<string, number>,
  works: WorkNode[],
  preferredId: string | undefined,
  stepMap: Map<string, number>,
  graph: WorkGraph = WORK_GRAPHS.all,
): { laneMap: Map<string, number>; mainLane: number } {
  let laneCount = laneMap.size > 0 ? Math.max(...laneMap.values()) + 1 : 1;
  if (laneCount <= 2) return { laneMap, mainLane: 0 };

  const weightByLane = new Map<number, number>();
  for (const work of works) {
    const lane = laneMap.get(work.id);
    if (lane === undefined) continue;
    const degree =
      (graph.incoming.get(work.id)?.length ?? 0) + (graph.outgoing.get(work.id)?.length ?? 0);
    weightByLane.set(lane, (weightByLane.get(lane) ?? 0) + degree);
  }

  let mainLane: number;
  const preferredLane = preferredId !== undefined ? laneMap.get(preferredId) : undefined;
  if (preferredLane !== undefined) {
    mainLane = preferredLane;
  } else {
    mainLane = 0;
    let maxWeight = -1;
    for (const [lane, weight] of weightByLane) {
      if (weight > maxWeight) {
        maxWeight = weight;
        mainLane = lane;
      }
    }
  }

  // Lane numbers get reused; move unrelated threads off the center lane.
  const threadCounts = new Map<string, number>();
  for (const work of works) {
    if (laneMap.get(work.id) === mainLane && work.thread) {
      threadCounts.set(work.thread, (threadCounts.get(work.thread) ?? 0) + 1);
    }
  }
  let mainThread: string | undefined;
  let mainThreadCount = 0;
  for (const [thread, count] of threadCounts) {
    if (count > mainThreadCount) {
      mainThreadCount = count;
      mainThread = thread;
    }
  }

  // A thread moved off stays together, in one lane of its own.
  const centeredLaneMap = new Map(laneMap);
  if (mainThread) {
    const movedTo = new Map<string, number>();
    const movedWith = new Map<string, string>();
    for (const work of works) {
      if (laneMap.get(work.id) === mainLane && work.thread !== mainThread) {
        // Under the work it follows, should that have moved with it.
        const leader = (graph.incoming.get(work.id) ?? []).find((p) => movedWith.has(p));
        const key = work.thread ?? (leader ? movedWith.get(leader)! : work.id);
        movedWith.set(work.id, key);
        if (!movedTo.has(key)) movedTo.set(key, laneCount++);
        centeredLaneMap.set(work.id, movedTo.get(key)!);
      }
    }
  }

  const firstRowByLane = new Map<number, number>();
  for (const work of works) {
    const lane = centeredLaneMap.get(work.id);
    if (lane === undefined) continue;
    const row = stepMap.get(work.id) ?? 0;
    const current = firstRowByLane.get(lane);
    if (current === undefined || row < current) firstRowByLane.set(lane, row);
  }

  const byRowThenWeight = (a: number, b: number) => {
    const rowDiff = (firstRowByLane.get(a) ?? 0) - (firstRowByLane.get(b) ?? 0);
    return rowDiff !== 0 ? rowDiff : (weightByLane.get(b) ?? 0) - (weightByLane.get(a) ?? 0);
  };
  const otherLanes = Array.from({ length: laneCount }, (_, i) => i)
    .filter((l) => l !== mainLane)
    .sort(byRowThenWeight);

  const left: number[] = [];
  const right: number[] = [];
  otherLanes.forEach((lane, index) => {
    (index % 2 === 0 ? left : right).push(lane);
  });
  left.sort((a, b) => -byRowThenWeight(a, b));
  right.sort(byRowThenWeight);

  const newOrder = [...left, mainLane, ...right];
  const remap = new Map(newOrder.map((oldLane, newIndex) => [oldLane, newIndex]));

  return {
    laneMap: new Map([...centeredLaneMap].map(([id, lane]) => [id, remap.get(lane)!])),
    mainLane: remap.get(mainLane)!,
  };
}
