import { expect, test } from "vitest";

import { layOutTimeline } from "./earth-timeline";

const timeline = layOutTimeline();
const lane = (earth: string) => timeline.lanes.find((l) => l.earth === earth)!;

test("the MCU's lane is the trunk along the top, the rest in the order they appear", () => {
  expect(timeline.lanes[0].earth).toBe("616");
  const rest = timeline.lanes.slice(1).map((l) => l.from);
  expect(rest).toEqual([...rest].sort((a, b) => a - b));
});

test("each work sits on its home Earth's lane, in release order, never on top of another", () => {
  for (const { dots } of timeline.lanes) {
    for (let i = 1; i < dots.length; i++) {
      expect(dots[i].x - dots[i - 1].x).toBeGreaterThanOrEqual(13);
    }
  }
  expect(lane("10005").dots.map((d) => d.work.id)).toContain("deadpool-and-wolverine");
});

test("No Way Home links the Raimi and Webb Earths to the MCU's, with who crossed", () => {
  const nwh = timeline.links.filter((l) => l.work.id === "spider-man-no-way-home");
  const raimi = nwh.find((l) => l.from === "96283" && l.to === "616")!;
  expect(raimi.people).toContain("peter-parker-raimi");
  expect(nwh.some((l) => l.from === "120703" && l.to === "616")).toBe(true);
  // Where people crossed, the work isn't linked a second time as only set there.
  expect(nwh.filter((l) => l.people.length === 0)).toEqual([]);
});

test("an Earth only reached, never home to a work, still gets its lane", () => {
  expect(lane("838").dots).toEqual([]);
  expect(timeline.links.some((l) => l.to === "838")).toBe(true);
});
