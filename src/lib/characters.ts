import { APPEARANCES } from "@/data/appearances";
import { CHARACTERS, type Character } from "@/data/characters";
import type { WorkNode } from "@/data/works";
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

// Everyone met so far: in any of the works watched, cameos too.
export function metCharacters(watched: ReadonlySet<string>): Set<string> {
  return new Set(
    CHARACTERS.filter(({ id }) => {
      const { main = [], cameo = [] } = APPEARANCES[id] ?? {};
      return main.some((w) => watched.has(w)) || cameo.some((w) => watched.has(w));
    }).map((c) => c.id),
  );
}
