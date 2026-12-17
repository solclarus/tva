import { describe, expect, it } from "vitest";

import { EARTH_META, earthsOf, EDGES, MEDIA, mediumOf, WORKS } from "@/data/works";

import {
  elbowPath,
  elbowPieces,
  mergedPath,
  passUnder,
  piecesPath,
  turnsEarly,
  underGap,
} from "./edge-path";
import { computeActiveSet, edgesToDraw } from "./focus";
import { GROUPS, groupKeyOf, isWorkVisible, PHASE_GROUP, regroup, type Grouping } from "./groups";
import { partOfLine } from "./lanes";
import {
  canvasSize,
  computeEdgeGeometry,
  computeGroupCards,
  computeLayout,
  computePhaseBands,
  computeSagaBands,
  timelineYear,
  type ViewMode,
} from "./layout";
import { METRICS, type NodeArt } from "./metrics";
import {
  computeEdgeVisibility,
  GLOBAL_STEP,
  getRelatedDistances,
  INCOMING,
  graphForMedia,
  graphForView,
  WORK_GRAPHS,
} from "./relations";
import {
  clampPan,
  fitBox,
  isZoomGesture,
  wheelPanDelta,
  wheelZoomFactor,
  zoomAround,
} from "./wheel-zoom";

const ALL: Grouping[] = (["franchise", "earth"] as const).map((by) => ({
  by,
  visible: new Set(GROUPS[by].map((group) => group.key)),
}));
const MODES: ViewMode[] = ["recommended", "release", "chronology"];

describe("works data", () => {
  it("gives phases to MCU works only", () => {
    // A phase holds a work to the MCU's rows.
    const outside = WORKS.filter((w) => w.phase !== undefined && w.franchise !== "mcu");
    expect(outside.map((w) => w.id)).toEqual([]);
  });

  it("ties every work outside the MCU to it, itself or through its Earth", () => {
    // MCU canon (Marvel Studios and Marvel Television) is on the map as is;
    // anything else must reach it through lines, references included, or
    // share its home Earth with a work that does (Madame Web, on Venom's).
    const canon = (w: (typeof WORKS)[number]) =>
      w.franchise === "mcu" || w.franchise === "marvel-tv";
    const neighbors = new Map(WORKS.map((w) => [w.id, [] as string[]]));
    for (const edge of EDGES) {
      neighbors.get(edge.from)!.push(edge.to);
      neighbors.get(edge.to)!.push(edge.from);
    }
    const reached = new Set(WORKS.filter(canon).map((w) => w.id));
    const queue = [...reached];
    while (queue.length > 0) {
      for (const next of neighbors.get(queue.shift()!)!) {
        if (reached.has(next)) continue;
        reached.add(next);
        queue.push(next);
      }
    }
    const tied = new Set(WORKS.filter((w) => reached.has(w.id)).map((w) => earthsOf(w)[0]));
    expect(WORKS.filter((w) => !tied.has(earthsOf(w)[0])).map((w) => w.id)).toEqual([]);
  });

  it("has unique ids", () => {
    expect(new Set(WORKS.map((w) => w.id)).size).toBe(WORKS.length);
  });

  it("has an ISO release date and a poster path (or none yet) for every work", () => {
    const invalid = WORKS.filter(
      (w) => !/^\d{4}-\d{2}-\d{2}$/.test(w.releaseDate) || !/^(\/\w+\.jpg)?$/.test(w.poster),
    ).map((w) => w.id);
    expect(invalid).toEqual([]);
  });

  it("gives every work a distinct title in each language", () => {
    // Search resolves a picked result by its title.
    for (const key of ["title", "titleJa"] as const) {
      const titles = WORKS.map((w) => w[key]);
      expect(titles.filter((t, i) => titles.indexOf(t) !== i)).toEqual([]);
    }
  });

  it("lists each work's Earths without duplicates", () => {
    const invalid = WORKS.filter((w) => {
      const earths = earthsOf(w);
      return (
        earths.length === 0 ||
        new Set(earths).size !== earths.length ||
        earths.some((earth) => !(earth in EARTH_META))
      );
    }).map((w) => w.id);
    expect(invalid).toEqual([]);
  });

  it("only depends on works that exist", () => {
    const ids = new Set(WORKS.map((w) => w.id));
    const dangling = EDGES.filter((edge) => !ids.has(edge.from));
    expect(dangling).toEqual([]);
  });
});

describe("GLOBAL_STEP", () => {
  it("places every work below all of its prerequisites", () => {
    for (const [child, parents] of INCOMING) {
      for (const parent of parents) {
        expect(GLOBAL_STEP.get(child)!).toBeGreaterThan(GLOBAL_STEP.get(parent)!);
      }
    }
  });

  it("stacks MCU phases as non-overlapping bands", () => {
    const mcu = WORKS.filter((w) => w.franchise === "mcu");
    const phases = [...new Set(mcu.map((w) => w.phase).filter((p) => p !== undefined))];
    for (const phase of phases) {
      const previous = mcu.filter((w) => w.phase === phase - 1);
      if (previous.length === 0) continue;
      const floor = Math.max(...previous.map((w) => GLOBAL_STEP.get(w.id)!));
      const intruders = mcu.filter((w) => w.phase === phase && GLOBAL_STEP.get(w.id)! <= floor);
      expect(intruders.map((w) => w.id)).toEqual([]);
    }
  });
});

describe("getRelatedDistances", () => {
  it("signs ancestors negative and descendants positive", () => {
    const distances = getRelatedDistances("avengers-endgame", "immediate");
    expect(distances.get("avengers-infinity-war")).toBe(-1);
    expect(distances.get("captain-marvel")).toBe(-1);
    expect(distances.get("black-widow")).toBe(1);
    expect([...distances.values()].every((d) => Math.abs(d) === 1)).toBe(true);
  });

  it("follows the whole chain in chain mode, never crossing direction", () => {
    const distances = getRelatedDistances("avengers-endgame", "chain");
    expect(distances.get("iron-man")).toBeLessThan(-1);
    expect(distances.has("avengers-endgame")).toBe(false);
    const selectedStep = GLOBAL_STEP.get("avengers-endgame")!;
    const misplaced = [...distances].filter(([id, d]) =>
      d < 0 ? GLOBAL_STEP.get(id)! >= selectedStep : GLOBAL_STEP.get(id)! <= selectedStep,
    );
    expect(misplaced).toEqual([]);
  });
});

describe("computeLayout", () => {
  for (const grouping of ALL) {
    for (const mode of MODES) {
      it(`gives every work its own in-bounds cell (${mode}, by ${grouping.by})`, () => {
        const { positions } = computeLayout(mode, grouping);
        expect(positions.size).toBe(WORKS.length);
        const outOfBounds = [...positions]
          .filter(([, { x, y }]) => x < 0 || x > 100 || y < 0 || y > 100)
          .map(([id]) => id);
        expect(outOfBounds).toEqual([]);
        const cells = [...positions.values()].map(({ x, y }) => `${x.toFixed(4)},${y.toFixed(4)}`);
        expect(new Set(cells).size).toBe(cells.length);
      });
    }
  }

  it("only lays out works from visible groups", () => {
    const byFranchise = computeLayout("recommended", {
      by: "franchise",
      visible: new Set(["mcu"]),
    });
    for (const id of byFranchise.positions.keys()) {
      expect(WORKS.find((w) => w.id === id)!.franchise).toBe("mcu");
    }
    const byEarth = computeLayout("release", { by: "earth", visible: new Set(["120703"]) });
    expect([...byEarth.positions.keys()].sort()).toEqual([
      "amazing-spider-man",
      "amazing-spider-man-2",
    ]);
  });
});

describe("elbowPath", () => {
  it("draws a straight line between aligned points", () => {
    expect(elbowPath({ x: 10, y: 0 }, { x: 10, y: 50 }, 1, 5, "y")).toBe("M 10 0 L 10 50");
  });

  it("bends with two arcs between offset points", () => {
    const path = elbowPath({ x: 10, y: 0 }, { x: 30, y: 50 }, 1, 5, "y");
    expect(path.match(/A /g)).toHaveLength(2);
    expect(path.startsWith("M 10 0")).toBe(true);
    expect(path.endsWith("L 30 50")).toBe(true);
  });
});

describe("the connections map's lines", () => {
  it("turn out at once, to run down the other lane, when told to", () => {
    const late = elbowPath({ x: 10, y: 0 }, { x: 30, y: 100 }, 1, 5, "y");
    const early = elbowPath({ x: 10, y: 0 }, { x: 30, y: 100 }, 1, 5, "y", true);
    expect(late).toContain("L 10 94");
    expect(early).toContain("L 30 100");
    expect(early).toContain("L 29 5");
  });

  it("pass under a line running down the lanes, broken either side of it", () => {
    const across = elbowPieces({ x: 0, y: 0 }, { x: 100, y: 50 }, 1, 5, "y");
    const upright = { edge: "other", at: 40, from: 0, to: 100 };
    const path = piecesPath(passUnder(across, "mine", [upright], 6, "y"));
    expect(path).toContain("L 34 45 M 46 45");
    // Its own upright stretches, and ones that stop short, leave it whole.
    const whole = piecesPath(across);
    expect(piecesPath(passUnder(across, "other", [upright], 6, "y"))).toBe(whole);
    expect(piecesPath(passUnder(across, "mine", [{ ...upright, to: 45 }], 6, "y"))).toBe(whole);
    expect(whole).toBe(elbowPath({ x: 0, y: 0 }, { x: 100, y: 50 }, 1, 5, "y"));
  });

  it("turn early only when their own lane is blocked and the other is clear", () => {
    const from = { x: 10, y: 0 };
    const to = { x: 50, y: 100 };
    expect(turnsEarly(from, to, [{ x: 10, y: 50 }], "y", 8)).toBe(true);
    expect(turnsEarly(from, to, [], "y", 8)).toBe(false);
    expect(turnsEarly(from, to, [{ x: 50, y: 50 }], "y", 8)).toBe(false);
    expect(
      turnsEarly(
        from,
        to,
        [
          { x: 10, y: 50 },
          { x: 50, y: 40 },
        ],
        "y",
        8,
      ),
    ).toBe(false);
  });

  for (const grouping of ALL) {
    for (const art of ["poster", "logo"] as NodeArt[]) {
      it(`never pass behind a work that isn't part of them (by ${grouping.by}, ${art})`, () => {
        const graph = WORK_GRAPHS.all;
        const layout = computeLayout("recommended", grouping, graph, art);
        const canvas = canvasSize(layout);
        const { node } = layout.metrics;
        const center = new Map(
          [...layout.positions].map(([id, p]) => [
            id,
            { x: (p.x / 100) * canvas.width, y: (p.y / 100) * canvas.height },
          ]),
        );
        const { stubPercent } = computeEdgeGeometry(
          canvas.height,
          layout.rowCount,
          node.height,
          layout.headerPx,
        );
        const stub = (stubPercent / 100) * canvas.height;
        const part = partOfLine(graph);
        const behind = graph.edges.flatMap((edge) => {
          const [a, b] = [center.get(edge.from)!, center.get(edge.to)!];
          const from = { x: a.x, y: a.y + node.height / 2 };
          const to = { x: b.x, y: b.y - node.height / 2 };
          const others = [...center].filter(
            ([id]) => id !== edge.from && id !== edge.to && !part(id, edge.from, edge.to),
          );
          const early = turnsEarly(
            from,
            to,
            others.map(([, c]) => c),
            "y",
            node.width,
          );
          const lines = elbowPieces(from, to, 12, stub, "y", early).filter(
            (piece) => piece.kind === "line",
          );
          return others
            .filter(([, c]) =>
              lines.some(
                (line) =>
                  Math.max(line.from.x, line.to.x) > c.x - node.width / 2 &&
                  Math.min(line.from.x, line.to.x) < c.x + node.width / 2 &&
                  Math.max(line.from.y, line.to.y) > c.y - node.height / 2 &&
                  Math.min(line.from.y, line.to.y) < c.y + node.height / 2,
              ),
            )
            .map(([id]) => `${edge.from} → ${edge.to} behind ${id}`);
        });
        expect(behind).toEqual([]);
      });
    }
  }
});

describe("lanes", () => {
  it("keep a thread moved off the middle lane together", () => {
    const { positions } = computeLayout("recommended", ALL[0]);
    const lanes = ["runaways-s1", "runaways-s2", "runaways-s3"].map((id) => positions.get(id)!.x);
    expect(new Set(lanes).size).toBe(1);
  });
});

describe("wheel input", () => {
  const wheel = (deltaY: number, extra: Partial<Parameters<typeof wheelPanDelta>[0]> = {}) => ({
    deltaX: 0,
    deltaY,
    deltaMode: 0,
    shiftKey: false,
    ...extra,
  });

  it("zooms only for pinch and modifier gestures", () => {
    expect(isZoomGesture({ ctrlKey: true, metaKey: false })).toBe(true);
    expect(isZoomGesture({ ctrlKey: false, metaKey: true })).toBe(true);
    expect(isZoomGesture({ ctrlKey: false, metaKey: false })).toBe(false);
  });

  it("pans opposite to the scroll delta, sideways with shift", () => {
    expect(wheelPanDelta(wheel(100))).toEqual({ x: -0, y: -100 });
    expect(wheelPanDelta(wheel(0, { deltaX: 40 }))).toEqual({ x: -40, y: -0 });
    expect(wheelPanDelta(wheel(100, { shiftKey: true }))).toEqual({ x: -100, y: 0 });
    expect(wheelPanDelta(wheel(3, { deltaMode: 1 })).y).toBe(-48);
  });

  it("zooms by the same ratio at any scale", () => {
    const step = wheelZoomFactor(wheel(-4));
    const a = zoomAround({ x: 0, y: 0, scale: 0.3 }, step, { x: 0, y: 0 }, 0.2, 1.5);
    const b = zoomAround({ x: 0, y: 0, scale: 0.6 }, step, { x: 0, y: 0 }, 0.2, 1.5);
    expect(a.scale / 0.3).toBeCloseTo(b.scale / 0.6);
  });

  it("undoes a pinch step with the opposite step", () => {
    expect(wheelZoomFactor(wheel(-4)) * wheelZoomFactor(wheel(4))).toBeCloseTo(1);
  });

  it("caps a ctrl+mouse notch and oversized deltas", () => {
    expect(wheelZoomFactor(wheel(-100))).toBeLessThan(1.25);
    expect(wheelZoomFactor(wheel(-3, { deltaMode: 1 }))).toBeLessThan(1.25);
    expect(wheelZoomFactor(wheel(-5000))).toBeLessThan(1.25);
  });

  it("keeps the point under the cursor fixed and clamps the scale", () => {
    const state = { x: -200, y: -100, scale: 0.6 };
    const point = { x: 400, y: 300 };
    const next = zoomAround(state, 1.2, point, 0.2, 1.5);
    const before = { x: (point.x - state.x) / state.scale, y: (point.y - state.y) / state.scale };
    const after = { x: (point.x - next.x) / next.scale, y: (point.y - next.y) / next.scale };
    expect(after.x).toBeCloseTo(before.x);
    expect(after.y).toBeCloseTo(before.y);
    expect(zoomAround(state, 100, point, 0.2, 1.5).scale).toBe(1.5);
    expect(zoomAround(state, 0.001, point, 0.2, 1.5).scale).toBe(0.2);
  });
});

describe("groups", () => {
  it("never lists an empty group", () => {
    for (const by of ["franchise", "earth"] as const) {
      const empty = GROUPS[by]
        .filter((group) => !WORKS.some((w) => groupKeyOf(w, by) === group.key))
        .map((group) => group.key);
      expect(empty).toEqual([]);
    }
  });
});

describe("regroup", () => {
  it("keeps the same works on screen when switching to Earths", () => {
    const byFranchise: Grouping = { by: "franchise", visible: new Set(["mcu"]) };
    const byEarth = regroup(byFranchise, "earth", WORKS);
    const before = WORKS.filter((w) => isWorkVisible(w, byFranchise)).map((w) => w.id);
    const after = WORKS.filter((w) => isWorkVisible(w, byEarth)).map((w) => w.id);
    expect(after).toEqual(expect.arrayContaining(before));
    expect(byEarth.visible.has("616")).toBe(true);
    expect(byEarth.visible.has("828")).toBe(true);
  });
});

describe("clampPan", () => {
  const content = { width: 2000, height: 1000 };
  const viewport = { width: 800, height: 600 };

  it("leaves an in-range position alone", () => {
    const state = { x: -300, y: -100, scale: 0.5 };
    expect(clampPan(state, content, viewport)).toEqual(state);
  });

  it("stops each edge at the viewport's center", () => {
    expect(clampPan({ x: 5000, y: 5000, scale: 0.5 }, content, viewport)).toEqual({
      x: 400,
      y: 300,
      scale: 0.5,
    });
    // Right/bottom edges: x + 2000 * 0.5 = 400, y + 1000 * 0.5 = 300.
    expect(clampPan({ x: -5000, y: -5000, scale: 0.5 }, content, viewport)).toEqual({
      x: -600,
      y: -200,
      scale: 0.5,
    });
  });

  it("keeps a timeline's edges near the viewport's, and centers one smaller than it", () => {
    // Left/top edge at most 96 in; right edge at most 96 in from the right.
    expect(clampPan({ x: 5000, y: 0, scale: 1 }, content, viewport, 96).x).toBe(96);
    expect(clampPan({ x: -5000, y: 0, scale: 1 }, content, viewport, 96).x).toBe(800 - 96 - 2000);
    // At a fifth the content is 400 × 200: in the middle.
    expect(clampPan({ x: 0, y: 0, scale: 0.2 }, content, viewport, 96)).toEqual({
      x: 200,
      y: 200,
      scale: 0.2,
    });
  });
});

describe("computeEdgeVisibility", () => {
  const all = new Set(WORKS.map((w) => w.id));

  it("gives nubs only to ends of drawn edges", () => {
    const { hasIncoming, hasOutgoing } = computeEdgeVisibility(all);
    for (const id of hasIncoming) expect(EDGES.some((e) => e.to === id)).toBe(true);
    for (const id of hasOutgoing) expect(EDGES.some((e) => e.from === id)).toBe(true);
  });

  it("drops nubs for edges faded out by a selection", () => {
    const active = new Set(["iron-man", "iron-man-2"]);
    const { hasIncoming, hasOutgoing } = computeEdgeVisibility(all, active);
    expect([...hasOutgoing]).toEqual(["iron-man"]);
    expect([...hasIncoming]).toEqual(["iron-man-2"]);
  });
});

describe("movies-only graph", () => {
  const movies = WORK_GRAPHS.movies;
  const ids = new Set(movies.works.map((w) => w.id));

  it("keeps only live-action films", () => {
    expect(movies.works.every((w) => mediumOf(w) === "movie")).toBe(true);
    expect(movies.works.some((w) => w.id === "spider-man-into-the-spider-verse")).toBe(false);
    expect(movies.works.length).toBe(WORKS.filter((w) => mediumOf(w) === "movie").length);
  });

  it("builds a graph for any mix of media", () => {
    const animation = graphForMedia(["animation"]);
    expect(animation.works.every((w) => w.animated)).toBe(true);
    // Across the Spider-Verse follows Into the Spider-Verse directly.
    expect(animation.incoming.get("spider-man-across-the-spider-verse")).toContain(
      "spider-man-into-the-spider-verse",
    );
    expect(graphForMedia(["movie", "series", "animation"])).toBe(WORK_GRAPHS.all);
  });

  it("only draws edges between films", () => {
    const stray = movies.edges.filter((e) => !ids.has(e.from) || !ids.has(e.to));
    expect(stray).toEqual([]);
  });

  it("bridges chains through hidden series", () => {
    // Multiverse of Madness builds on WandaVision, which follows Endgame.
    const parents = movies.incoming.get("doctor-strange-multiverse-of-madness") ?? [];
    expect(parents).toContain("avengers-endgame");
    expect(parents).not.toContain("wandavision");
  });

  it("still places every film below its prerequisites", () => {
    for (const [child, parents] of movies.incoming) {
      for (const parent of parents) {
        expect(movies.step.get(child)!).toBeGreaterThan(movies.step.get(parent)!);
      }
    }
  });

  it("lays out every film in each mode", () => {
    const grouping: Grouping = {
      by: "franchise",
      visible: new Set(GROUPS.franchise.map((g) => g.key)),
    };
    for (const mode of MODES) {
      expect(computeLayout(mode, grouping, movies).positions.size).toBe(movies.works.length);
    }
  });
});

describe("fitBox", () => {
  const viewport = { width: 1000, height: 800 };
  const insets = { left: 20, top: 80, right: 20, bottom: 200 };

  it("centers the box in the uncovered area", () => {
    const box = { left: 100, top: 100, right: 300, bottom: 200 };
    const { x, y, scale } = fitBox(box, viewport, insets, 0.2, 1.5);
    // The box's center lands on the center of the uncovered area.
    expect(x + 200 * scale).toBeCloseTo(20 + 960 / 2);
    expect(y + 150 * scale).toBeCloseTo(80 + 520 / 2);
  });

  it("scales to the tighter axis, within the limits", () => {
    const wide = fitBox({ left: 0, top: 0, right: 4800, bottom: 100 }, viewport, insets, 0.1, 1.5);
    expect(wide.scale).toBeCloseTo(960 / 4800);
    const tiny = fitBox({ left: 0, top: 0, right: 10, bottom: 10 }, viewport, insets, 0.2, 0.8);
    expect(tiny.scale).toBe(0.8);
    const huge = fitBox({ left: 0, top: 0, right: 1e6, bottom: 1e6 }, viewport, insets, 0.2, 0.8);
    expect(huge.scale).toBe(0.2);
  });

  it("keeps the focus in sight when the box can't fit", () => {
    const box = { left: 0, top: 0, right: 1000, bottom: 5000 };
    // 520px tall at 0.5 shows 1040 content px: the box's middle (2500) would
    // leave a focus at 4000 off screen, so the view centers on it.
    const mid = fitBox(box, viewport, insets, 0.5, 1, { x: 500, y: 4000 });
    expect(mid.scale).toBe(0.5);
    expect(mid.y + 4000 * 0.5).toBeCloseTo(80 + 520 / 2);
    // Near the box's end, the view stops at that end instead.
    const end = fitBox(box, viewport, insets, 0.5, 1, { x: 500, y: 4900 });
    expect(end.y + 5000 * 0.5).toBeCloseTo(80 + 520);
    // An axis that fits stays centered on the box.
    expect(mid.x + 500 * 0.5).toBeCloseTo(20 + 960 / 2);
  });
});

describe.each<NodeArt>(["poster", "logo"])("phase bands (%s)", (art) => {
  const { node, cardPad } = METRICS[art];
  for (const by of ["franchise", "earth"] as const) {
    it(`never take in works outside the phases (by ${by})`, () => {
      const grouping: Grouping = { by, visible: new Set(GROUPS[by].map((g) => g.key)) };
      const layout = computeLayout("recommended", grouping, WORK_GRAPHS.all, art);
      const bands = computePhaseBands("recommended", layout, grouping);
      const inside = WORKS.filter((w) => w.phase === undefined)
        .filter((w) => {
          const { x, y } = layout.positions.get(w.id)!;
          return bands.some(
            (band) =>
              x >= band.left &&
              x <= band.left + band.width &&
              y >= band.top &&
              y <= band.top + band.height,
          );
        })
        .map((w) => w.id);
      expect(inside).toEqual([]);
    });
  }

  it("place the One-Shots just outside their saga's frame", () => {
    const grouping: Grouping = {
      by: "franchise",
      visible: new Set(GROUPS.franchise.map((g) => g.key)),
    };
    const layout = computeLayout("recommended", grouping, WORK_GRAPHS.all, art);
    const sagas = computeSagaBands(layout, computePhaseBands("recommended", layout, grouping));
    const column = 100 / layout.totalLanes;
    for (const w of WORKS.filter((w) => w.id.startsWith("one-shot-"))) {
      const { x, y } = layout.positions.get(w.id)!;
      const saga = sagas.find((b) => y >= b.top && y <= b.top + b.height)!;
      const right = saga.left + saga.width;
      // Outside the frame, but within a few lanes of it.
      expect(x).toBeGreaterThan(right);
      expect(x - right).toBeLessThan(3 * column);
    }
  });

  it("sit wholly inside the card that holds the phases, with room to spare", () => {
    for (const by of ["franchise", "earth"] as const) {
      const grouping: Grouping = { by, visible: new Set(GROUPS[by].map((g) => g.key)) };
      const layout = computeLayout("recommended", grouping, WORK_GRAPHS.all, art);
      const sagas = computeSagaBands(layout, computePhaseBands("recommended", layout, grouping));
      const card = computeGroupCards("recommended", layout, grouping, sagas).find(
        (c) => c.key === PHASE_GROUP[by],
      )!;
      expect(sagas.length).toBe(3);
      for (const saga of sagas) {
        expect(saga.left).toBeGreaterThan(card.left);
        expect(saga.top).toBeGreaterThan(card.top);
        expect(saga.left + saga.width).toBeLessThan(card.left + card.width);
        expect(saga.top + saga.height).toBeLessThan(card.top + card.height);
      }
    }
  });

  it("keep neighboring group cards evenly apart", () => {
    for (const by of ["franchise", "earth"] as const) {
      const grouping: Grouping = { by, visible: new Set(GROUPS[by].map((g) => g.key)) };
      const layout = computeLayout("recommended", grouping, WORK_GRAPHS.all, art);
      const sagas = computeSagaBands(layout, computePhaseBands("recommended", layout, grouping));
      const cards = computeGroupCards("recommended", layout, grouping, sagas).sort(
        (a, b) => a.left - b.left,
      );
      const gaps = cards
        .slice(1)
        .map((card, i) => card.left - (cards[i].left + cards[i].width))
        .map((gap) => Math.round(gap * 1000));
      expect(new Set(gaps).size).toBe(1);
    }
  });

  it("line up the top edges of cards starting in the first row, on rows the cards share", () => {
    for (const by of ["franchise", "earth"] as const) {
      const grouping: Grouping = { by, visible: new Set(GROUPS[by].map((g) => g.key)) };
      const layout = computeLayout("recommended", grouping, WORK_GRAPHS.all, art);
      const { height } = canvasSize(layout);
      const sagas = computeSagaBands(layout, computePhaseBands("recommended", layout, grouping));
      const cards = computeGroupCards("recommended", layout, grouping, sagas);
      const firstRow = cards.filter((card) =>
        WORKS.some((w) => groupKeyOf(w, by) === card.key && WORK_GRAPHS.all.step.get(w.id) === 0),
      );
      expect(new Set(firstRow.map((c) => Math.round((c.top / 100) * height))).size).toBe(1);
      // Works in one step sit at one height whatever their card, so a line
      // between cards bends in the gap between rows on both sides.
      const rows = new Map<number, Set<number>>();
      for (const w of WORKS) {
        const step = WORK_GRAPHS.all.step.get(w.id)!;
        const y = Math.round((layout.positions.get(w.id)!.y / 100) * height);
        rows.set(step, (rows.get(step) ?? new Set()).add(y));
      }
      expect([...rows.values()].filter((ys) => ys.size > 1)).toEqual([]);
      // A card starting lower never reaches past its first poster by more
      // than its padding.
      for (const card of cards.filter((c) => !firstRow.includes(c))) {
        const ys = WORKS.filter((w) => groupKeyOf(w, by) === card.key).map(
          (w) => layout.positions.get(w.id)!.y,
        );
        expect(Math.round(((Math.min(...ys) - card.top) / 100) * height)).toBe(
          node.height / 2 + cardPad,
        );
      }
    }
  });

  it("keep neighboring saga frames a card padding apart", () => {
    const grouping: Grouping = {
      by: "franchise",
      visible: new Set(GROUPS.franchise.map((g) => g.key)),
    };
    const layout = computeLayout("recommended", grouping, WORK_GRAPHS.all, art);
    const { height } = canvasSize(layout);
    const sagas = computeSagaBands(layout, computePhaseBands("recommended", layout, grouping));
    const gaps = sagas
      .slice(1)
      .map((saga, i) => ((saga.top - (sagas[i].top + sagas[i].height)) / 100) * height);
    expect(gaps.map(Math.round)).toEqual([cardPad, cardPad]);
    expect(sagas[0].top).toBeGreaterThanOrEqual(0);
  });

  it("shrink to the rows their works sit in when filtered", () => {
    // Grouped by Earth with animation only, Phase 5 on Earth-616 is just
    // I Am Groot S2; the band used to reach down to Phase 6's first row.
    const graph = graphForMedia(["animation"]);
    for (const grouping of [
      { by: "franchise", visible: new Set(GROUPS.franchise.map((g) => g.key)) },
      { by: "earth", visible: new Set(GROUPS.earth.map((g) => g.key)) },
    ] satisfies Grouping[]) {
      const layout = computeLayout("recommended", grouping, graph, art);
      const row = 100 / (graph.maxStep + 1);
      for (const band of computePhaseBands("recommended", layout, grouping)) {
        const rows = new Set(
          graph.works
            .filter(
              (w) =>
                w.phase === band.phase && groupKeyOf(w, grouping.by) === PHASE_GROUP[grouping.by],
            )
            .map((w) => graph.step.get(w.id)),
        );
        expect(Math.round((band.height + 0.5) / row)).toBe(rows.size);
      }
    }
  });
});

describe("Earth grouping", () => {
  it("keeps another franchise on Earth-616 outside the MCU phase bands", () => {
    const grouping: Grouping = { by: "earth", visible: new Set(GROUPS.earth.map((g) => g.key)) };
    const layout = computeLayout("recommended", grouping);
    const bands = computePhaseBands("recommended", layout, grouping);
    const inside = WORKS.filter((w) => w.franchise === "defenders")
      .filter((w) => {
        const { x } = layout.positions.get(w.id)!;
        return bands.some((band) => x >= band.left && x <= band.left + band.width);
      })
      .map((w) => w.id);
    expect(inside).toEqual([]);
  });
});

describe("computeActiveSet", () => {
  const graph = WORK_GRAPHS.all;
  const grouping: Grouping = {
    by: "franchise",
    visible: new Set(GROUPS.franchise.map((g) => g.key)),
  };
  const base = { distances: new Map<string, number>(), grouping, graph };

  it("is null when nothing is selected or focused", () => {
    expect(
      computeActiveSet({
        ...base,
        selectedId: null,
        focusedPhase: undefined,
        focusedGroup: undefined,
      }),
    ).toBeNull();
  });

  it("prefers a selection and its relatives over a focused group", () => {
    const set = computeActiveSet({
      ...base,
      selectedId: "iron-man",
      distances: new Map([["iron-man-2", 1]]),
      focusedPhase: 3,
      focusedGroup: "x-men",
    });
    // Its own, the work that follows it, and the one that refers to it.
    expect([...set!].sort()).toEqual(["incredible-hulk", "iron-man", "iron-man-2"]);
  });

  it("takes a phase's works from the phase group only", () => {
    const set = computeActiveSet({
      ...base,
      selectedId: null,
      focusedPhase: 1,
      focusedGroup: undefined,
    });
    expect(set!.has("iron-man")).toBe(true);
    expect([...set!].every((id) => WORKS.find((w) => w.id === id)!.franchise === "mcu")).toBe(true);
  });

  it("takes a group's works", () => {
    const set = computeActiveSet({
      ...base,
      selectedId: null,
      focusedPhase: undefined,
      focusedGroup: "ssu",
    });
    expect(set!.has("venom")).toBe(true);
    expect(set!.has("iron-man")).toBe(false);
  });
});

describe("edgesToDraw", () => {
  const edges = WORK_GRAPHS.all.edges;

  it("draws every edge in recommended mode", () => {
    expect(edgesToDraw("recommended", edges)).toBe(edges);
  });

  it("draws nothing in timelines", () => {
    expect(edgesToDraw("release", edges)).toEqual([]);
    expect(edgesToDraw("chronology", edges)).toEqual([]);
  });
});

describe("release timeline", () => {
  const grouping: Grouping = {
    by: "franchise",
    visible: new Set(GROUPS.franchise.map((g) => g.key)),
  };
  const layout = computeLayout("release", grouping);
  const grid = layout.timeline!;
  const box = (id: string) => {
    const { x, y } = layout.positions.get(id)!;
    const { width, height } = layout.size!;
    const { node } = layout.metrics;
    return {
      left: (x / 100) * width - node.width / 2,
      right: (x / 100) * width + node.width / 2,
      top: (y / 100) * height - node.height / 2,
      bottom: (y / 100) * height + node.height / 2,
    };
  };

  it("puts each work in its franchise's lane, lanes in the franchises' order", () => {
    expect(grid.lanes.map((lane) => lane.key)).toEqual(
      GROUPS.franchise.map((g) => g.key).filter((key) => WORKS.some((w) => w.franchise === key)),
    );
    for (const work of WORKS) {
      const { y } = layout.positions.get(work.id)!;
      const lane = grid.lanes.find((l) => y > l.top && y < l.bottom)!;
      expect(lane.key).toBe(work.franchise);
    }
  });

  it("runs the years left to right, a lane's works in a year in release order", () => {
    const at = (id: string) => layout.positions.get(id)!;
    const lane = (id: string) => grid.lanes.find((l) => at(id).y > l.top && at(id).y < l.bottom)!;
    const outOfOrder = WORKS.flatMap((a) =>
      WORKS.filter((b) => {
        const [ya, yb] = [a.releaseDate.slice(0, 4), b.releaseDate.slice(0, 4)];
        const readBefore =
          at(a.id).y < at(b.id).y || (at(a.id).y === at(b.id).y && at(a.id).x < at(b.id).x);
        return (
          (ya < yb && at(a.id).x >= at(b.id).x) ||
          (ya === yb && lane(a.id) === lane(b.id) && a.releaseDate < b.releaseDate && !readBefore)
        );
      }).map((b) => `${a.id} → ${b.id}`),
    );
    expect(outOfOrder).toEqual([]);
    const years = grid.years.map((y) => y.year);
    expect(years).toEqual(Array.from({ length: years.length }, (_, i) => years[0] + i));
  });

  it("never overlaps two works", () => {
    const boxes = WORKS.map((w) => ({ id: w.id, ...box(w.id) }));
    const touching = boxes.flatMap((a, i) =>
      boxes
        .slice(i + 1)
        .filter((b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom)
        .map((b) => `${a.id} × ${b.id}`),
    );
    expect(touching).toEqual([]);
  });
});

describe("chronology timeline", () => {
  const grouping: Grouping = { by: "franchise", visible: new Set(["mcu"]) };
  const layout = computeLayout("chronology", grouping);
  const mcu = WORKS.filter((w) => w.franchise === "mcu");

  it("runs the story's years left to right, a lane's works in story order (reading on to a second row)", () => {
    const outOfOrder = mcu.flatMap((a) =>
      mcu
        .filter((b) => {
          const pa = layout.positions.get(a.id)!;
          const pb = layout.positions.get(b.id)!;
          const [ya, yb] = [timelineYear(a, "chronology"), timelineYear(b, "chronology")];
          // Read as text is: down a row, or along the same one.
          const readBefore = pa.y < pb.y || (pa.y === pb.y && pa.x < pb.x);
          return (
            (ya < yb && pa.x >= pb.x) ||
            (ya === yb && a.chronologyOrder < b.chronologyOrder && !readBefore)
          );
        })
        .map((b) => `${a.id} → ${b.id}`),
    );
    expect(outOfOrder).toEqual([]);
  });
});

describe("mergedPath", () => {
  it("draws a stretch shared by several edges once", () => {
    const a = elbowPieces({ x: 0, y: 0 }, { x: 0, y: 50 }, 1, 5, "y");
    const b = elbowPieces({ x: 0, y: 20 }, { x: 0, y: 80 }, 1, 5, "y");
    expect(mergedPath([a, b])).toBe("M 0 0 L 0 80");
  });

  it("keeps separate stretches apart", () => {
    const a = elbowPieces({ x: 0, y: 0 }, { x: 0, y: 10 }, 1, 5, "y");
    const b = elbowPieces({ x: 0, y: 20 }, { x: 0, y: 30 }, 1, 5, "y");
    expect(mergedPath([a, b])).toBe("M 0 0 L 0 10 M 0 20 L 0 30");
  });
});

describe("graphForView", () => {
  const rowsUsed = (layout: ReturnType<typeof computeLayout>) =>
    new Set([...layout.positions.values()].map((p) => p.y.toFixed(3))).size;

  for (const id of ["x-men", "daredevil-s1", "spider-man-2002"]) {
    it(`leaves no empty rows when only ${id}'s franchise shows`, () => {
      const work = WORKS.find((w) => w.id === id);
      if (!work) return;
      const grouping: Grouping = {
        by: "franchise",
        visible: new Set([groupKeyOf(work, "franchise")]),
      };
      const graph = graphForView(MEDIA, grouping);
      const layout = computeLayout("recommended", grouping, graph);
      expect(
        graph.works.every((w) => groupKeyOf(w, "franchise") === groupKeyOf(work, "franchise")),
      ).toBe(true);
      expect(rowsUsed(layout)).toBe(layout.rowCount);
    });
  }

  it("is the media filter's graph when every group shows", () => {
    const grouping: Grouping = { by: "earth", visible: new Set(GROUPS.earth.map((g) => g.key)) };
    expect(graphForView(MEDIA, grouping)).toBe(graphForMedia(MEDIA));
  });
});

describe("a line passing under another", () => {
  it("ends, round end and all, where a corner would start, at any zoom", () => {
    const radius = 12;
    const width = 3.5;
    for (const zoom of [0.3, 0.6, 1, 2]) {
      // On screen: the gap, less the round end's half width, is the
      // corner's radius at that zoom.
      const gap = underGap(radius, width, zoom);
      expect(gap * zoom - width / 2).toBeCloseTo(radius * zoom, 9);
    }
  });

  it("leaves more of the canvas as the map zooms out", () => {
    expect(underGap(12, 3.5, 0.3)).toBeGreaterThan(underGap(12, 3.5, 1));
  });
});
