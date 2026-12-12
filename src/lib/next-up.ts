import { isUpcoming, WORKS, type WorkNode } from "@/data/works";
import { FRANCHISE_ORDER } from "@/lib/graph/groups";
import { WORK_BY_ID, WORK_GRAPHS } from "@/lib/graph/relations";

// The watch order home walks through, every work in it, upcoming ones
// included. The MCU leads, in its recommended order (the works out of it
// placed by release among them); whatever one of them builds on from
// elsewhere comes just before it (the earlier Spider-Men before No Way
// Home, Fox's X-Men before Deadpool & Wolverine). Then the rest, franchise
// by franchise as the lists order them, the legacy films last, each in
// release order, again after whatever it builds on.
export const RECOMMENDED: WorkNode[] = (() => {
  const needs = (id: string) => [...(WORK_GRAPHS.all.incoming.get(id) ?? [])];
  const earlier = (a: WorkNode, b: WorkNode) =>
    a.releaseDate.localeCompare(b.releaseDate) || a.chronologyOrder - b.chronologyOrder;

  // The MCU's line: its recommended chain (which names a few works from
  // elsewhere) with the rest of the MCU placed by release where all it
  // must follow within the line is placed.
  const chain = WORKS.filter((w) => w.recommendedOrder !== null).sort(
    (a, b) => a.recommendedOrder! - b.recommendedOrder!,
  );
  const inLine = new Set(
    [...chain, ...WORKS.filter((w) => w.franchise === "mcu")].map((w) => w.id),
  );
  const after = new Map([...inLine].map((id) => [id, needs(id).filter((p) => inLine.has(p))]));
  chain.forEach((w, i) => i > 0 && after.get(w.id)!.push(chain[i - 1].id));
  const line: WorkNode[] = [];
  const placedInLine = new Set<string>();
  const left = WORKS.filter((w) => inLine.has(w.id)).sort(earlier);
  while (left.length > 0) {
    const ready = left.findIndex((w) => after.get(w.id)!.every((id) => placedInLine.has(id)));
    // Should the chain and the map disagree, the earliest left goes on.
    const [work] = left.splice(Math.max(0, ready), 1);
    placedInLine.add(work.id);
    line.push(work);
  }

  // Each work goes after whatever it builds on not yet placed, earliest
  // first, those after theirs in turn.
  const done = new Set<string>();
  const order: WorkNode[] = [];
  const place = (work: WorkNode) => {
    if (done.has(work.id)) return;
    done.add(work.id);
    const before = needs(work.id)
      .filter((id) => !done.has(id))
      .map((id) => WORK_BY_ID.get(id)!)
      .sort(earlier);
    for (const prerequisite of before) place(prerequisite);
    order.push(work);
  };
  for (const work of line) place(work);
  const rank = new Map(FRANCHISE_ORDER.map((f, i) => [f, i]));
  for (const work of [...WORKS].sort(
    (a, b) => rank.get(a.franchise)! - rank.get(b.franchise)! || earlier(a, b),
  )) {
    place(work);
  }
  return order;
})();

// What to watch next: the first works in the recommended order not yet
// watched and already out, `count` of them. Empty once everything out is
// watched.
export function nextUp(watched: ReadonlySet<string>, count = 4, today = new Date()): WorkNode[] {
  return RECOMMENDED.filter((w) => !watched.has(w.id) && !isUpcoming(w, today)).slice(0, count);
}

// What's still to come, soonest first.
export function comingSoon(count = 5, today = new Date()): WorkNode[] {
  return WORKS.filter((w) => isUpcoming(w, today))
    .sort((a, b) => a.releaseDate.localeCompare(b.releaseDate))
    .slice(0, count);
}

// Where the viewer stands in the recommended order: the index of the next
// work to watch, the first out not yet watched, or the order's length once
// everything out is watched. The order leads with the MCU and leaves the
// legacy films for last, so a work skipped is one worth coming back for.
export function journeyIndex(watched: ReadonlySet<string>, today = new Date()): number {
  const index = RECOMMENDED.findIndex((w) => !watched.has(w.id) && !isUpcoming(w, today));
  return index === -1 ? RECOMMENDED.length : index;
}
