import { useState } from "react";

import { setWatched, useWatched } from "./watched";

// Marking several works at once: each tap flips a work between watched and
// not, kept at once (leaving keeps everything as it was left). What was
// flipped this time round is remembered only to show it and count it; a
// work flipped back to how it stood drops out of that count.
export function useBulkMark() {
  const watched = useWatched();
  // Each work flipped this time, with how it stood before.
  const [before, setBefore] = useState<ReadonlyMap<string, boolean>>(new Map());
  const setMany = (ids: readonly string[], on: boolean) => {
    const next = new Map(before);
    for (const id of ids) {
      const was = next.has(id) ? next.get(id)! : watched.has(id);
      if (was === on) next.delete(id);
      else next.set(id, was);
    }
    setBefore(next);
    setWatched(ids, on);
  };
  return {
    isOn: (id: string) => watched.has(id),
    changed: (id: string) => before.has(id),
    changes: before.size,
    setMany,
    flip: (id: string) => setMany([id], !watched.has(id)),
    // A new round: forget what was flipped (it stays flipped).
    reset: () => setBefore(new Map()),
  };
}
