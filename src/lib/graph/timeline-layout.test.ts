import { describe, expect, it } from "vitest";

import { GROUPS, groupKeyOf, type Grouping } from "./groups";
import { WORK_GRAPHS } from "./relations";
import { computeTimelineLayout, timelineSortKey, timelineYear } from "./timeline-layout";

const graph = WORK_GRAPHS.all;
const everything: Grouping = {
  by: "franchise",
  visible: new Set(GROUPS.franchise.map((group) => group.key)),
};

describe.each(["release", "chronology"] as const)("the %s timeline", (mode) => {
  const layout = computeTimelineLayout(mode, everything, graph);
  const years = layout.timeline!.years;

  it("places every work once, inside the canvas", () => {
    expect(layout.positions.size).toBe(graph.works.length);
    for (const { x, y } of layout.positions.values()) {
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(100);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(100);
    }
  });

  it("runs the years left to right, each starting where the last ends", () => {
    for (let i = 1; i < years.length; i++) {
      expect(years[i].year).toBeGreaterThan(years[i - 1].year);
      expect(years[i].x).toBeCloseTo(years[i - 1].x + years[i - 1].width, 6);
    }
  });

  it("puts each work inside its own year's columns", () => {
    for (const work of graph.works) {
      const year = years.find((y) => y.year === timelineYear(work, mode))!;
      const { x } = layout.positions.get(work.id)!;
      expect(x).toBeGreaterThan(year.x);
      expect(x).toBeLessThan(year.x + year.width);
    }
  });

  it("gives each lane one franchise, in the lists' order, top to bottom", () => {
    const lanes = layout.timeline!.lanes;
    const order = GROUPS.franchise.map((group) => group.key);
    expect(lanes.map((lane) => order.indexOf(lane.key))).toEqual(
      [...lanes.map((lane) => order.indexOf(lane.key))].sort((a, b) => a - b),
    );
    for (const work of graph.works) {
      const lane = lanes.find((l) => l.key === groupKeyOf(work, "franchise"))!;
      const { y } = layout.positions.get(work.id)!;
      expect(y).toBeGreaterThan(lane.top);
      expect(y).toBeLessThan(lane.bottom);
    }
  });

  it("keeps a lane's works in a year in order, left to right then the next row", () => {
    for (const lane of layout.timeline!.lanes) {
      const inLane = graph.works
        .filter((w) => groupKeyOf(w, "franchise") === lane.key)
        .sort((a, b) => timelineSortKey(a, mode).localeCompare(timelineSortKey(b, mode)));
      for (let i = 1; i < inLane.length; i++) {
        const [a, b] = [inLane[i - 1], inLane[i]];
        if (timelineYear(a, mode) !== timelineYear(b, mode)) continue;
        const [pa, pb] = [layout.positions.get(a.id)!, layout.positions.get(b.id)!];
        // The next in a year is to the right on the same row, or on a lower one.
        expect(pb.y > pa.y || (pb.y === pa.y && pb.x > pa.x)).toBe(true);
      }
    }
  });

  it("makes a quiet year narrower than the busiest", () => {
    const widths = years.map((y) => y.width);
    expect(Math.min(...widths)).toBeLessThan(Math.max(...widths));
  });
});

describe("release order", () => {
  it("gives every year from the first to the last its place, even an empty one", () => {
    const years = computeTimelineLayout("release", everything, graph).timeline!.years.map(
      (y) => y.year,
    );
    expect(years).toEqual(Array.from({ length: years.length }, (_, i) => years[0] + i));
  });

  it("lays out only the lanes that are shown", () => {
    const mcuOnly: Grouping = { by: "franchise", visible: new Set(["mcu"]) };
    const layout = computeTimelineLayout("release", mcuOnly, graph);
    expect(layout.timeline!.lanes.map((lane) => lane.key)).toEqual(["mcu"]);
    expect(
      [...layout.positions.keys()].every(
        (id) => graph.works.find((w) => w.id === id)!.franchise === "mcu",
      ),
    ).toBe(true);
  });
});

describe("a work's place in the story", () => {
  it("is its in-story year when known, else its release year", () => {
    const withSetYear = graph.works.find((w) => w.setYear !== undefined)!;
    expect(timelineYear(withSetYear, "chronology")).toBe(withSetYear.setYear);
    expect(timelineYear(withSetYear, "release")).toBe(Number(withSetYear.releaseDate.slice(0, 4)));
  });
});
