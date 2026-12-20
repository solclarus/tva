import { describe, expect, it } from "vitest";

import { CITIES, citySpots, SPOTS, type CityId } from "@/data/locations";

import { cityRect, HEIGHT, placeLabels, project, WIDTH } from "./world-plane";

describe("the flat map", () => {
  it("has every place on it", () => {
    const off = SPOTS.filter((spot) => {
      const { x, y } = project(spot.lat, spot.lon);
      return x < 0 || x > WIDTH || y < 0 || y > HEIGHT;
    });
    expect(off.map((spot) => spot.name)).toEqual([]);
  });

  it.each(Object.keys(CITIES) as CityId[])("shows every place in %s close up", (city) => {
    const view = cityRect(city);
    const out = citySpots(city).filter((spot) => {
      const { x, y } = project(spot.lat, spot.lon);
      return x < view.x || y < view.y || x > view.x + view.width || y > view.y + view.height;
    });
    expect(out.map((spot) => spot.name)).toEqual([]);
  });

  it("keeps a city's shapes true: as many units to a mile north as east", () => {
    const here = project(40.7, -74);
    const north = project(40.8, -74);
    const east = project(40.7, -74 + 0.1 / Math.cos((40.75 * Math.PI) / 180));
    expect((here.y - north.y) / (east.x - here.x)).toBeCloseTo(1, 2);
  });

  it("stands labels where they cover no other and no dot", () => {
    const size = { width: 100, height: 40 };
    expect(
      placeLabels([
        { x: 0, y: 0, ...size },
        { x: 40, y: 0, ...size },
      ]),
    ).toEqual([
      { side: "left", large: false },
      { side: "right", large: false },
    ]);
  });

  it("always names the first, and hides a label with no room", () => {
    const size = { width: 100, height: 40 };
    const crowd = [0, 1, 2, 3].map((i) => ({ x: i * 9, y: i * 9, ...size }));
    const sides = placeLabels([{ x: 14, y: 14, ...size }, ...crowd]);
    expect(sides[0]).not.toBeNull();
    expect(sides).toContain(null);
  });

  it("keeps a label on screen when it can", () => {
    const pin = { x: 90, y: 50, width: 60, height: 20 };
    expect(placeLabels([pin], { left: 0, right: 100, top: 0, bottom: 100 })[0]?.side).toBe("left");
  });

  it("keeps a label's works off where they'd run off the screen", () => {
    const label = { width: 60, height: 20, large: { width: 120, height: 80 } };
    const screen = { left: 0, right: 150, top: 0, bottom: 60 };
    expect(placeLabels([{ x: 20, y: 30, ...label }], screen)[0]?.large).toBe(false);
  });

  it("shows a label's works only where they cover nothing", () => {
    const label = { width: 60, height: 20, large: { width: 120, height: 80 } };
    const alone = placeLabels([{ x: 0, y: 0, ...label }]);
    expect(alone[0]?.large).toBe(true);
    // In a crowd, the first takes the room; the one in the middle, last,
    // keeps to its name.
    const crowd = [-1, 0, 1].flatMap((row) =>
      [-1, 0, 1].map((col) => ({ x: col * 70, y: row * 50 })),
    );
    const middleLast = [...crowd.filter((p) => p.x || p.y), { x: 0, y: 0 }];
    const placed = placeLabels(middleLast.map((p) => ({ ...p, ...label })));
    expect(placed[0]?.large).toBe(true);
    expect(placed.at(-1)?.large).toBeFalsy();
  });
});
