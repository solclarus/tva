import { APPEARANCES, BILLING, LEADS } from "@/data/appearances";
import { CHARACTERS, SUPPORTING, type Character } from "@/data/characters";
import { WORKS, type EarthId, type WorkNode } from "@/data/works";
import type { Appearance } from "@/lib/credits";
import { WORK_GRAPHS } from "@/lib/graph/relations";
import { inWatchOrder } from "@/lib/graph/watch-order";

// A character's works in watch order, each marked main or cameo.
export function characterWorks(id: string): { work: WorkNode; appearance: Appearance }[] {
  const { main = [], cameo = [] } = APPEARANCES[id] ?? {};
  const cameos = new Set(cameo);
  return inWatchOrder([...main, ...cameo], WORK_GRAPHS.all).map((work) => ({
    work,
    appearance: cameos.has(work.id) ? "cameo" : "main",
  }));
}

// The characters in a work: credited ones first, then cameos, each in the
// order they're listed.
export function charactersIn(workId: string): { character: Character; appearance: Appearance }[] {
  const found = CHARACTERS.flatMap(
    (character): { character: Character; appearance: Appearance }[] => {
      const { main = [], cameo = [] } = APPEARANCES[character.id] ?? {};
      if (main.includes(workId)) return [{ character, appearance: "main" }];
      if (cameo.includes(workId)) return [{ character, appearance: "cameo" }];
      return [];
    },
  );
  return [
    ...found.filter((f) => f.appearance === "main"),
    ...found.filter((f) => f.appearance === "cameo"),
  ];
}

// How many works a character is in, cameos too.
export function worksCount(id: string): number {
  const { main = [], cameo = [] } = APPEARANCES[id] ?? {};
  return main.length + cameo.length;
}

const MCU_WORKS = new Set(WORKS.filter((w) => w.franchise === "mcu").map((w) => w.id));

// Everyone the characters' map, tiles and list show, and an Earth's
// people: the supporting cast left out (`SUPPORTING`), and on Earth-616
// anyone the MCU's own works don't feature (only the Netflix or ABC
// series), unless they lead a work of their own.
export const MAPPED: Character[] = CHARACTERS.filter(
  (c) =>
    !SUPPORTING.has(c.id) &&
    (c.earth !== "616" ||
      (APPEARANCES[c.id]?.main ?? []).some((w) => MCU_WORKS.has(w)) ||
      (LEADS[c.id] ?? 0) > 0),
);

// An Earth's people (its supporting cast left out), the most central
// first: those who lead the most works (billed first), then by how high
// they're billed across the rest, so its lead comes first, as on the
// characters view.
export function peopleOf(earth: EarthId): Character[] {
  const weight = (c: Character) => (LEADS[c.id] ?? 0) * 1000 + (BILLING[c.id] ?? 0);
  return MAPPED.filter((c) => c.earth === earth).sort(
    (a, b) => weight(b) - weight(a) || a.id.localeCompare(b.id),
  );
}
