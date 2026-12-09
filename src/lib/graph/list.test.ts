import { describe, expect, it } from "vitest";

import { GROUPS, type Grouping } from "./groups";
import { listPhaseOf, listSections, runKey } from "./list";
import { graphForMedia, WORK_BY_ID, WORK_GRAPHS } from "./relations";

const grouping: Grouping = {
  by: "franchise",
  visible: new Set(GROUPS.franchise.map((g) => g.key)),
};
const ids = (mode: "recommended" | "release" | "chronology", graph = WORK_GRAPHS.all) =>
  listSections(mode, grouping, graph).flatMap((s) => s.works.map((w) => w.id));

describe("listSections", () => {
  it("lists every visible work once in each mode", () => {
    for (const mode of ["recommended", "release", "chronology"] as const) {
      const list = ids(mode);
      expect(new Set(list).size).toBe(WORK_GRAPHS.all.works.length);
      expect(list.length).toBe(WORK_GRAPHS.all.works.length);
    }
  });

  it("groups recommended order by franchise, the MCU's first, by phase, and by release", () => {
    const sections = listSections("recommended", grouping, WORK_GRAPHS.all);
    expect(sections[0].kind === "group" && sections[0].key).toBe("mcu");
    for (const section of sections) {
      expect(section.kind).toBe("group");
      if (section.kind !== "group") continue;
      expect(new Set(section.works.map((w) => w.franchise))).toEqual(new Set([section.key]));
      const keys = section.works.map((w) => [listPhaseOf(w) ?? Infinity, w.releaseDate] as const);
      const sorted = [...keys].sort((a, b) => a[0] - b[0] || a[1].localeCompare(b[1]));
      expect(keys).toEqual(sorted);
    }
    const decades = listSections("release", grouping, WORK_GRAPHS.all).map(
      (s) => s.kind === "decade" && s.decade,
    );
    expect(decades).toEqual([...decades].sort());
  });

  it("keeps each phase together in recommended order", () => {
    for (const section of listSections("recommended", grouping, WORK_GRAPHS.all)) {
      const runs = section.works.map(runKey).filter((key, i, keys) => key !== keys[i - 1]);
      const phases = runs.filter((key) => key.startsWith("phase:"));
      expect(new Set(phases).size).toBe(phases.length);
    }
  });

  it("follows the media filter", () => {
    const list = ids("release", graphForMedia(["animation"]));
    expect(list).toContain("what-if-s1");
    expect(list).not.toContain("iron-man");
  });
});

describe("the list's phases", () => {
  it("puts the One-Shots in the phase running when they came out", () => {
    const of = (id: string) => listPhaseOf(WORK_BY_ID.get(id)!);
    expect(of("one-shot-the-consultant")).toBe(1);
    expect(of("one-shot-item-47")).toBe(1);
    expect(of("one-shot-agent-carter")).toBe(2);
    expect(of("one-shot-all-hail-the-king")).toBe(2);
  });
});
