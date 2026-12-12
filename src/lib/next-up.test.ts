import { describe, expect, it } from "vitest";

import { isUpcoming, WORKS } from "@/data/works";

import { WORK_GRAPHS } from "./graph/relations";
import { comingSoon, journeyIndex, nextUp, RECOMMENDED } from "./next-up";

const TODAY = new Date(2026, 11, 2);

describe("nextUp", () => {
  it("starts at the head of the order: the MCU's first", () => {
    const [first] = nextUp(new Set(), 1, TODAY);
    expect(first.id).toBe("iron-man");
  });

  it("skips what's watched, and keeps to the order", () => {
    const [first, second] = nextUp(new Set(), 2, TODAY);
    const after = nextUp(new Set([first.id]), 4, TODAY);
    expect(after[0].id).toBe(second.id);
    const at = after.map((w) => RECOMMENDED.indexOf(w));
    expect(at).toEqual([...at].sort((a, b) => a - b));
  });

  it("leaves out what isn't out yet, and is empty once everything out is watched", () => {
    const out = WORKS.filter((w) => !isUpcoming(w, TODAY)).map((w) => w.id);
    expect(nextUp(new Set(out), 4, TODAY)).toEqual([]);
  });
});

describe("RECOMMENDED", () => {
  it("holds every work once, the MCU's in its own order", () => {
    expect(new Set(RECOMMENDED.map((w) => w.id)).size).toBe(WORKS.length);
    const mcu = RECOMMENDED.filter((w) => w.recommendedOrder !== null).map(
      (w) => w.recommendedOrder!,
    );
    expect(mcu).toEqual([...mcu].sort((a, b) => a - b));
    // Each after what it builds on.
    const at = new Map(RECOMMENDED.map((w, i) => [w.id, i]));
    for (const [id, parents] of WORK_GRAPHS.all.incoming)
      for (const parent of parents) expect(at.get(parent)!).toBeLessThan(at.get(id)!);
  });
});

describe("comingSoon", () => {
  it("lists only works still to come, soonest first", () => {
    const soon = comingSoon(5, TODAY);
    expect(soon.every((w) => isUpcoming(w, TODAY))).toBe(true);
    const dates = soon.map((w) => w.releaseDate);
    expect(dates).toEqual([...dates].sort());
  });
});

describe("journeyIndex", () => {
  it("points at the next work in the recommended order", () => {
    expect(journeyIndex(new Set(), TODAY)).toBe(0);
    const [first, second] = nextUp(new Set(), 2, TODAY);
    expect(RECOMMENDED[journeyIndex(new Set([first.id]), TODAY)].id).toBe(second.id);
  });

  it("comes back for an MCU work missed before going on elsewhere", () => {
    const mcu = RECOMMENDED.filter((w) => w.franchise === "mcu" && !isUpcoming(w, TODAY));
    const missed = mcu[5];
    const watched = new Set(mcu.filter((w) => w !== missed).map((w) => w.id));
    expect(RECOMMENDED[journeyIndex(watched, TODAY)].id).toBe(missed.id);
  });

  it("runs to the end once everything out is watched", () => {
    const out = WORKS.filter((w) => !isUpcoming(w, TODAY)).map((w) => w.id);
    expect(journeyIndex(new Set(out), TODAY)).toBe(RECOMMENDED.length);
  });
});
