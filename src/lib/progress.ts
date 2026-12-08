import { EARTH, SPACE, SPOTS } from "@/data/locations";
import { FRANCHISE_META, isUpcoming, WORKS, type Franchise, type WorkNode } from "@/data/works";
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

  const franchises = (Object.keys(FRANCHISE_META) as Franchise[])
    .map((franchise) => ({
      franchise,
      ...tally(
        out.filter((w) => w.franchise === franchise),
        watched,
      ),
    }))
    .filter((t) => t.total > 0);

  return { works: tally(out, watched), minutes, phases, franchises };
}

// The places the works watched are set in, busiest first, and how many
// worlds off Earth.
export function visitedPlaces(watched: ReadonlySet<string>) {
  const earth = SPOTS.filter((spot) => spot.works.some((id) => watched.has(id))).sort(
    (a, b) =>
      b.works.filter((id) => watched.has(id)).length -
      a.works.filter((id) => watched.has(id)).length,
  );
  const space = SPACE.filter(
    (world) => world.key !== EARTH && world.works.some((id) => watched.has(id)),
  ).length;
  return { earth, space };
}
