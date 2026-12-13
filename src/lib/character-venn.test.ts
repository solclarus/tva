import { describe, expect, it } from "vitest";

import { APPEARANCES } from "@/data/appearances";
import { CHARACTER_BY_ID, CHARACTERS } from "@/data/characters";
import { CROSSINGS } from "@/data/crossings";
import { earthsOf, WORKS } from "@/data/works";
import { MAPPED } from "@/lib/characters";

import {
  HUB,
  hollowLayout,
  standouts,
  earthThreads,
  CANVAS,
  CIRCLES,
  LABEL,
  labelAnchor,
  placeCharacters,
  ringLayout,
  SPACING,
} from "./character-venn";

const circle = (earth: string) => CIRCLES.find((c) => c.earth === earth)!;

describe("the characters' Earths", () => {
  it("are circles apart from each other, on the canvas", () => {
    const outside = CIRCLES.filter(
      (a) =>
        a.x - a.r < 0 || a.x + a.r > CANVAS.width || a.y - a.r < 0 || a.y + a.r > CANVAS.height,
    );
    expect(outside.map((c) => c.earth)).toEqual([]);
    const touching = CIRCLES.flatMap((a, i) =>
      CIRCLES.slice(i + 1)
        .filter((b) => Math.hypot(a.x - b.x, a.y - b.y) <= a.r + b.r)
        .map((b) => `${a.earth} / ${b.earth}`),
    );
    expect(touching).toEqual([]);
  });

  it("keep every Earth's name on the canvas", () => {
    const off = CIRCLES.filter((c) => {
      const at = labelAnchor(c);
      return (
        at.x - LABEL.width / 2 < 0 ||
        at.x + LABEL.width / 2 > CANVAS.width ||
        at.y - LABEL.height / 2 < 0 ||
        at.y + LABEL.height / 2 > CANVAS.height
      );
    });
    expect(off.map((c) => c.earth)).toEqual([]);
  });

  it("keep each Earth's name off the other circles", () => {
    const covering = CIRCLES.flatMap((c) => {
      const at = labelAnchor(c);
      const box = {
        left: at.x - LABEL.width / 2,
        right: at.x + LABEL.width / 2,
        top: at.y - LABEL.height / 2,
        bottom: at.y + LABEL.height / 2,
      };
      return CIRCLES.filter((o) => {
        if (o === c) return false;
        const x = Math.max(box.left, Math.min(o.x, box.right));
        const y = Math.max(box.top, Math.min(o.y, box.bottom));
        // Grazing an edge is all right; reaching into a circle isn't.
        return Math.hypot(o.x - x, o.y - y) < o.r - 16;
      }).map((o) => `${c.earth}'s name on ${o.earth}`);
    });
    expect(covering).toEqual([]);
  });

  it("include every Earth the works are set on", () => {
    const earths = new Set(WORKS.flatMap((w) => earthsOf(w)));
    earths.delete("multiverse");
    const missing = [...earths].filter((e) => !CIRCLES.some((c) => c.earth === e));
    expect(missing).toEqual([]);
  });

  it("include every Earth a character comes from", () => {
    const missing = [...new Set(CHARACTERS.map((c) => c.earth))].filter(
      (e) => !CIRCLES.some((c) => c.earth === e),
    );
    expect(missing).toEqual([]);
  });

  it("list crossings to another Earth with a circle, in a work the character is in", () => {
    for (const { character, to, work } of CROSSINGS) {
      const c = CHARACTER_BY_ID.get(character);
      expect(c?.id).toBe(character);
      expect(to).not.toBe(c!.earth);
      expect(CIRCLES.map((k) => k.earth)).toContain(to);
      const { main, cameo = [] } = APPEARANCES[character];
      expect([...main, ...cameo]).toContain(work);
    }
  });

  const placed = placeCharacters();

  it("show everyone who crossed: a thread never counts someone left off the map", () => {
    const mapped = new Set(MAPPED.map((c) => c.id));
    expect(CROSSINGS.filter((c) => !mapped.has(c.character)).map((c) => c.character)).toEqual([]);
  });

  it("place every character with a circle in their own (the supporting cast left off), and only there", () => {
    const withCircle = MAPPED.filter((c) => CIRCLES.some((k) => k.earth === c.earth));
    expect(placed).toHaveLength(withCircle.length);
    const wrong = placed.flatMap((p) =>
      CIRCLES.filter(
        (c) => Math.hypot(p.x - c.x, p.y - c.y) < c.r !== (c.earth === p.character.earth),
      ).map((c) => `${p.character.id} / ${c.earth}`),
    );
    expect(wrong).toEqual([]);
  });

  it("seat those who crossed, besides each Earth's lead, nearer where they went than the rest", () => {
    const leads = standouts();
    const leadOf = (earth: string) =>
      placed.find((p) => p.character.earth === earth && leads.get(p.character.id) === "lead");
    const farther = placed
      .filter((p) => p.crossings.length > 0 && leadOf(p.character.earth) !== p)
      .filter((p) => {
        const to = circle(p.crossings[0].to);
        const d = (q: { x: number; y: number }) => Math.hypot(q.x - to.x, q.y - to.y);
        return placed.some(
          (q) =>
            q.crossings.length === 0 &&
            q.character.earth === p.character.earth &&
            leadOf(q.character.earth) !== q &&
            d(q) < d(p),
        );
      });
    expect(farther.map((p) => p.character.id)).toEqual([]);
  });

  it("leave a crowded Earth's middle to its name, its lead nearest it: Iron Man, and each Spider-Man", () => {
    const distanceIn = (earth: string) => {
      const c = circle(earth);
      return (id: string) => {
        const p = placed.find((q) => q.character.id === id)!;
        return Math.hypot(p.x - c.x, p.y - c.y);
      };
    };
    for (const [earth, lead] of [
      ["616", "tony-stark"],
      ["96283", "peter-parker-raimi"],
      ["120703", "peter-parker-webb"],
      ["1610", "miles-morales"],
      ["86445", "peter-parker-86445"],
    ]) {
      const d = distanceIn(earth);
      const here = placed.filter((p) => p.character.earth === earth).map((p) => d(p.character.id));
      expect(Math.min(...here)).toBeGreaterThanOrEqual(HUB - 1);
      expect(d(lead)).toBeLessThan(Math.min(...here) + 1);
    }
    // One alone stands in the middle.
    const stan = placed.find((p) => p.character.earth === "1218")!;
    expect(Math.hypot(stan.x - circle("1218").x, stan.y - circle("1218").y)).toBeLessThan(1);
  });

  it("lay out a crowded Earth round an empty middle, every icon the spacing apart", () => {
    for (let n = 2; n <= 80; n++) {
      const points = hollowLayout(n);
      expect(points).toHaveLength(n);
      for (const p of points) expect(Math.hypot(p.x, p.y)).toBeGreaterThanOrEqual(HUB - 0.5);
      for (const [i, p] of points.entries()) {
        for (const q of points.slice(i + 1)) {
          expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeGreaterThanOrEqual(SPACING - 0.5);
        }
      }
    }
  });

  it("lay out any number in a pattern that keeps every icon the spacing apart", () => {
    const tight = Array.from({ length: 80 }, (_, i) => i + 1).filter((n) => {
      const points = ringLayout(n);
      return (
        points.length !== n ||
        points.some((p, i) =>
          points.slice(i + 1).some((q) => Math.hypot(p.x - q.x, p.y - q.y) < SPACING - 0.5),
        )
      );
    });
    expect(tight).toEqual([]);
  });

  it("keep icons the grid's spacing apart", () => {
    const overlapping = placed.flatMap((p, i) =>
      placed
        .slice(i + 1)
        .filter((q) => Math.hypot(p.x - q.x, p.y - q.y) < SPACING - 0.5)
        .map((q) => `${p.character.id} / ${q.character.id}`),
    );
    expect(overlapping).toEqual([]);
  });
});

describe("threads between Earths", () => {
  const threads = earthThreads();
  it("gathers everyone who crossed between two Earths into one thread, either way", () => {
    const raimi = threads.find((t) => t.a === "616" && t.b === "96283")!;
    expect(raimi.people).toEqual(
      expect.arrayContaining(["peter-parker-raimi", "norman-osborn", "otto-octavius"]),
    );
    expect(raimi.works).toEqual(["spider-man-no-way-home"]);
    // They came to the MCU's Earth: the way its pulse runs.
    expect(raimi.toward).toBe("616");
    const keys = threads.map((t) => `${t.a}|${t.b}`);
    expect(new Set(keys).size).toBe(keys.length);
  });
  it("runs every thread clear of the other Earths and of every name", () => {
    const through: string[] = [];
    for (const thread of threads) {
      const a = circle(thread.a);
      const b = circle(thread.b);
      const d = Math.hypot(b.x - a.x, b.y - a.y);
      for (let along = a.r; along <= d - b.r; along += 2) {
        const x = a.x + ((b.x - a.x) * along) / d;
        const y = a.y + ((b.y - a.y) * along) / d;
        for (const c of CIRCLES) {
          const name = labelAnchor(c);
          if (
            (c !== a && c !== b && Math.hypot(x - c.x, y - c.y) < c.r + 8) ||
            (Math.abs(x - name.x) < LABEL.width / 2 && Math.abs(y - name.y) < LABEL.height / 2)
          )
            through.push(`${thread.a}–${thread.b} through ${c.earth}`);
        }
      }
    }
    expect([...new Set(through)]).toEqual([]);
  });
});
