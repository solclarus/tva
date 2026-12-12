import { isUpcoming, WORKS, type WorkNode, type Franchise } from "@/data/works";
import { FRANCHISE_ORDER } from "@/lib/graph/groups";
import { runtimeOf } from "@/lib/runtime";

// How far the viewer is through what's out. Works still to come aren't
// counted: they can't be watched yet.
export interface Tally {
  watched: number;
  total: number;
}

export interface Progress {
  works: Tally;
  // Minutes, counting works with a known running time.
  minutes: Tally;
  // The MCU, phase by phase.
  phases: Array<Tally & { phase: number }>;
  // Every franchise with something out.
  franchises: Array<Tally & { franchise: Franchise }>;
}

function tally(works: WorkNode[], watched: ReadonlySet<string>): Tally {
  return { watched: works.filter((w) => watched.has(w.id)).length, total: works.length };
}

export function progressOf(watched: ReadonlySet<string>, today = new Date()): Progress {
  const out = WORKS.filter((w) => !isUpcoming(w, today));
  const minutes = { watched: 0, total: 0 };
  for (const work of out) {
    const runtime = runtimeOf(work)?.minutes ?? 0;
    minutes.total += runtime;
    if (watched.has(work.id)) minutes.watched += runtime;
  }

  const phases = [
    ...new Set(out.flatMap((w) => (w.franchise === "mcu" && w.phase ? [w.phase] : []))),
  ]
    .sort((a, b) => a - b)
    .map((phase) => ({
      phase,
      ...tally(
        out.filter((w) => w.franchise === "mcu" && w.phase === phase),
        watched,
      ),
    }));

  // In the lists' order: the MCU first, the legacy films last.
  const franchises = FRANCHISE_ORDER.map((franchise) => ({
    franchise,
    ...tally(
      out.filter((w) => w.franchise === franchise),
      watched,
    ),
  })).filter((t) => t.total > 0);

  return { works: tally(out, watched), minutes, phases, franchises };
}
