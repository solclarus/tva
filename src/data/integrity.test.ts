import { describe, expect, it } from "vitest";

import { timelineSortKey } from "../lib/graph/timeline-layout";
import { APPEARANCES, BILLING, LEADS, PORTRAITS } from "./appearances";
import { CHARACTER_IMAGES, CHARACTER_PAGES } from "./character-images";
import { CHARACTERS, SUPPORTING } from "./characters";
import { CROSSINGS } from "./crossings";
import { LOGOS } from "./logos";
import { PROVIDERS } from "./providers";
import { REVIEWED } from "./reviewed-on-tmdb";
import { ROUTES } from "./routes";
import { RUNTIMES } from "./runtimes";
import { WORKS } from "./works";

// The hand-kept data checked against itself: every id it names exists, no
// list repeats itself, and the prerequisites never loop. A failure names
// what's wrong, so the fix is in the message.
const WORK_IDS = new Set(WORKS.map((w) => w.id));
const CHARACTER_IDS = new Set(CHARACTERS.map((c) => c.id));
const repeated = (values: readonly (string | number)[]) =>
  values.filter((v, i) => values.indexOf(v) !== i);
const missing = (ids: Iterable<string>, known: Set<string>) =>
  [...ids].filter((id) => !known.has(id));

describe("works", () => {
  it("depend on no work twice, nor on themselves", () => {
    const wrong = WORKS.flatMap((w) => {
      const ids = (w.dependsOn ?? []).map((d) => d.id);
      return [
        ...repeated(ids).map((id) => `${w.id} lists ${id} twice`),
        ...(ids.includes(w.id) ? [`${w.id} depends on itself`] : []),
      ];
    });
    expect(wrong).toEqual([]);
  });

  it("never depend on one another in a loop", () => {
    const parents = new Map(WORKS.map((w) => [w.id, (w.dependsOn ?? []).map((d) => d.id)]));
    const placed = new Set<string>();
    let left = [...parents.keys()];
    while (left.length > 0) {
      const ready = left.filter((id) => parents.get(id)!.every((p) => placed.has(p)));
      if (ready.length === 0) break;
      for (const id of ready) placed.add(id);
      left = left.filter((id) => !placed.has(id));
    }
    expect(left, "works caught in a loop of prerequisites").toEqual([]);
  });

  it("keep their orders unique: the story's order within a year, and the recommended", () => {
    expect(repeated(WORKS.map((w) => timelineSortKey(w, "chronology")))).toEqual([]);
    expect(
      repeated(WORKS.filter((w) => w.recommendedOrder !== null).map((w) => w.recommendedOrder!)),
    ).toEqual([]);
  });

  it("point at TMDB entries no other work, nor the reviewed list, already holds", () => {
    const keys = WORKS.map(
      (w) => `${w.tmdb.type}/${w.tmdb.id}${w.tmdb.season ? `/season/${w.tmdb.season}` : ""}`,
    );
    expect(repeated(keys), "works sharing a TMDB entry").toEqual([]);
    expect(
      keys.filter((key) => key in REVIEWED),
      "works still on the reviewed list",
    ).toEqual([]);
  });
});

describe("the data keyed by work", () => {
  it("names only works on the map", () => {
    expect(missing(Object.keys(RUNTIMES), WORK_IDS), "runtimes").toEqual([]);
    expect(missing(Object.keys(PROVIDERS), WORK_IDS), "providers").toEqual([]);
    expect(missing(Object.keys(LOGOS), WORK_IDS), "logos").toEqual([]);
  });
});

describe("routes", () => {
  it("each name their works, a goal or both, all on the map, none twice", () => {
    expect(repeated(ROUTES.map((r) => r.id))).toEqual([]);
    const wrong = ROUTES.flatMap((r) => {
      const ids = [...(r.works ?? []), ...(r.goal ? [r.goal] : [])];
      return [
        ...(!r.works && !r.goal ? [`${r.id} needs works or a goal`] : []),
        ...missing(ids, WORK_IDS).map((id) => `${r.id} names ${id}`),
        ...repeated(ids).map((id) => `${r.id} lists ${id} twice`),
      ];
    });
    expect(wrong).toEqual([]);
  });
});

describe("characters", () => {
  it("left off the map as supporting are characters", () => {
    const ids = new Set(CHARACTERS.map((c) => c.id));
    expect([...SUPPORTING].filter((id) => !ids.has(id))).toEqual([]);
  });

  it("have unique ids, and their works are on the map", () => {
    expect(repeated(CHARACTERS.map((c) => c.id))).toEqual([]);
    expect(
      CHARACTERS.flatMap((c) => missing(c.notIn ?? [], WORK_IDS).map((id) => `${c.id}: ${id}`)),
      "notIn",
    ).toEqual([]);
  });

  it("appear only in works on the map, each once", () => {
    expect(missing(Object.keys(APPEARANCES), CHARACTER_IDS), "unknown characters").toEqual([]);
    const wrong = Object.entries(APPEARANCES).flatMap(([id, { main, cameo = [] }]) => [
      ...missing([...main, ...cameo], WORK_IDS).map((work) => `${id} in ${work}`),
      ...repeated([...main, ...cameo]).map((work) => `${id} in ${work} twice`),
    ]);
    expect(wrong).toEqual([]);
  });

  it("keep their pictures and pages under their own ids", () => {
    expect(missing(Object.keys(CHARACTER_IMAGES), CHARACTER_IDS), "images").toEqual([]);
    expect(missing(Object.keys(CHARACTER_PAGES), CHARACTER_IDS), "pages").toEqual([]);
  });

  it("cross to another Earth in a work they're in", () => {
    const byId = new Map(CHARACTERS.map((c) => [c.id, c]));
    const wrong = CROSSINGS.flatMap((x) => {
      const character = byId.get(x.character);
      if (!character) return [`${x.character} is no character`];
      const works = [
        ...(APPEARANCES[x.character]?.main ?? []),
        ...(APPEARANCES[x.character]?.cameo ?? []),
      ];
      return [
        ...(WORK_IDS.has(x.work) ? [] : [`${x.character}: ${x.work} is not on the map`]),
        ...(works.includes(x.work) ? [] : [`${x.character} isn't credited in ${x.work}`]),
        ...(character.earth === x.to ? [`${x.character} crosses to their own Earth`] : []),
      ];
    });
    expect(wrong).toEqual([]);
  });

  it("are the only keys of the credits' tables", () => {
    for (const [name, table] of Object.entries({ PORTRAITS, BILLING, LEADS })) {
      expect({ [name]: missing(Object.keys(table), CHARACTER_IDS) }).toEqual({ [name]: [] });
    }
  });
});
