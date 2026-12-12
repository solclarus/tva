import { isUpcoming, WORKS, type WorkNode } from "@/data/works";
import { WORK_GRAPHS } from "@/lib/graph/relations";

// The watch order home walks through, every work in it, upcoming ones
// included: each after what it builds on, the recommended order's works in
// that order, and otherwise the earliest out first.
export const RECOMMENDED: WorkNode[] = (() => {
  // What each must come after: what it builds on (`needs`), and that plus
  // the work before it in the recommended order (`after`).
  const needs = new Map<string, string[]>(
    WORKS.map((w) => [w.id, [...(WORK_GRAPHS.all.incoming.get(w.id) ?? [])]]),
  );
  const after = new Map([...needs].map(([id, parents]) => [id, [...parents]]));
  const chain = WORKS.filter((w) => w.recommendedOrder !== null).sort(
    (a, b) => a.recommendedOrder! - b.recommendedOrder!,
  );
  chain.forEach((w, i) => i > 0 && after.get(w.id)!.push(chain[i - 1].id));
  const earlier = (a: WorkNode, b: WorkNode) =>
    a.releaseDate.localeCompare(b.releaseDate) || a.chronologyOrder - b.chronologyOrder;
  const done = new Set<string>();
  const order: WorkNode[] = [];
  const left = [...WORKS].sort(earlier);
  while (left.length > 0) {
    // The earliest out with all it must follow placed; should the
    // recommended order and the map disagree, the map wins.
    const ready = (rule: Map<string, string[]>) =>
      left.findIndex((w) => rule.get(w.id)!.every((id) => done.has(id)));
    const first = ready(after);
    const i = first !== -1 ? first : Math.max(0, ready(needs));
    const [work] = left.splice(i, 1);
    done.add(work.id);
    order.push(work);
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
// work to watch, or the order's length once everything out is watched.
export function journeyIndex(watched: ReadonlySet<string>, today = new Date()): number {
  const index = RECOMMENDED.findIndex((w) => !watched.has(w.id) && !isUpcoming(w, today));
  return index === -1 ? RECOMMENDED.length : index;
}
