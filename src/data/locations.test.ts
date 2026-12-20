import { describe, expect, it } from "vitest";

import { WORK_BY_ID } from "@/lib/graph/relations";

import { CITIES, GLOBE_SPOTS, onEarth, PLACES, SPACE, SPOTS } from "./locations";
import { earthsOf } from "./works";

describe("places", () => {
  it("belong to works on the map, and sit on the globe", () => {
    expect(Object.keys(PLACES).filter((id) => !WORK_BY_ID.has(id))).toEqual([]);
    const off = Object.entries(PLACES).flatMap(([id, places]) =>
      places
        .filter((p) => Math.abs(p.lat) > 90 || Math.abs(p.lon) > 180 || !p.name || !p.nameJa)
        .map((p) => `${id}: ${p.name}`),
    );
    expect(off).toEqual([]);
  });

  it("are on an Earth their work is set on or crosses into", () => {
    const wrong = Object.entries(PLACES).flatMap(([id, places]) =>
      places
        .filter((p) => !earthsOf(WORK_BY_ID.get(id)!).includes(p.earth))
        .map((p) => `${id}: ${p.name} on ${p.earth}`),
    );
    expect(wrong).toEqual([]);
  });

  it("tell one city's Earths apart, and stand as one pin on the globe", () => {
    const pins = GLOBE_SPOTS.filter((s) => s.city === "new-york");
    expect(pins).toHaveLength(1);
    expect(pins[0].name).toBe(CITIES["new-york"].name);
    const raimi = onEarth(pins[0], "96283");
    expect(raimi?.works).toEqual(["spider-man-2002", "spider-man-2", "spider-man-3"]);
    expect(onEarth(pins[0], "26320")).toBeNull();
  });

  it("set worlds off Earth in works on the map", () => {
    expect(SPACE.flatMap((s) => s.works).filter((id) => !WORK_BY_ID.has(id))).toEqual([]);
  });

  it("give every real place its country", () => {
    const missing = SPOTS.filter(
      (s) => !s.fictional && !s.country && !/Arctic|Indian Ocean|Alps/.test(s.name),
    ).map((s) => s.name);
    expect(missing).toEqual([]);
  });
});
