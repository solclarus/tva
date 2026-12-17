import type { Axis, Point } from "./layout";

function sign(n: number) {
  return n < 0 ? -1 : 1;
}

function isClockwiseTurn(inVec: readonly [number, number], outVec: readonly [number, number]) {
  return outVec[0] === -inVec[1] && outVec[1] === inVec[0];
}

// An elbow edge as its straight runs and rounded corners, in drawing order.
export type EdgePiece =
  | { kind: "line"; from: Point; to: Point }
  | { kind: "arc"; from: Point; to: Point; r: number; sweep: 0 | 1 };

// Whether an edge turns out of its own lane at once, to run down the lane
// of the node it leads to: when a node sits in its own lane on the way and
// none in the other. `between` are the middles of the nodes that aren't
// part of the edge, `node` a node's size across the lanes.
export function turnsEarly(
  from: Point,
  to: Point,
  between: Iterable<Point>,
  axis: Axis,
  node: number,
): boolean {
  const cross = axis === "y" ? "x" : "y";
  let [own, other] = [false, false];
  for (const center of between) {
    if (center[axis] <= from[axis] || center[axis] >= to[axis]) continue;
    own ||= Math.abs(center[cross] - from[cross]) < node / 2;
    other ||= Math.abs(center[cross] - to[cross]) < node / 2;
  }
  return own && !other;
}

// An edge from one node down to another: along its own lane to just short
// of the other's row, across, and in; or, `early`, across at once and down
// the other's lane (see `turnsEarly`).
export function elbowPieces(
  from: Point,
  to: Point,
  cornerRadius: number,
  stubPercent: number,
  axis: Axis,
  early = false,
): EdgePiece[] {
  const cross = axis === "y" ? "x" : "y";
  if (to[cross] === from[cross]) return [{ kind: "line", from, to }];

  const at = (primary: number, crossVal: number) =>
    axis === "y" ? { x: crossVal, y: primary } : { x: primary, y: crossVal };

  const stub = Math.min(stubPercent, Math.abs(to[axis] - from[axis]) / 2);
  const mid = early
    ? from[axis] + sign(to[axis] - from[axis]) * stub
    : to[axis] - sign(to[axis] - from[axis]) * stub;

  const d1 = sign(mid - from[axis]);
  const dc = sign(to[cross] - from[cross]);
  const d2 = sign(to[axis] - mid);
  const r = Math.min(
    cornerRadius,
    Math.abs(mid - from[axis]),
    Math.abs(to[axis] - mid),
    Math.abs(to[cross] - from[cross]) / 2,
  );
  if (r <= 0.01) {
    const bend1 = at(mid, from[cross]);
    const bend2 = at(mid, to[cross]);
    return [
      { kind: "line", from, to: bend1 },
      { kind: "line", from: bend1, to: bend2 },
      { kind: "line", from: bend2, to },
    ];
  }

  const leg1: readonly [number, number] = axis === "y" ? [0, d1] : [d1, 0];
  const turn: readonly [number, number] = axis === "y" ? [dc, 0] : [0, dc];
  const leg2: readonly [number, number] = axis === "y" ? [0, d2] : [d2, 0];

  const arcStart = at(mid - d1 * r, from[cross]);
  const arcEnd1 = at(mid, from[cross] + dc * r);
  const arcStart2 = at(mid, to[cross] - dc * r);
  const arcEnd2 = at(mid + d2 * r, to[cross]);

  return [
    { kind: "line", from, to: arcStart },
    { kind: "arc", from: arcStart, to: arcEnd1, r, sweep: isClockwiseTurn(leg1, turn) ? 1 : 0 },
    { kind: "line", from: arcEnd1, to: arcStart2 },
    { kind: "arc", from: arcStart2, to: arcEnd2, r, sweep: isClockwiseTurn(turn, leg2) ? 1 : 0 },
    { kind: "line", from: arcEnd2, to },
  ];
}

// A stretch of an edge that runs along the lanes, by which edge it is.
export interface Upright {
  edge: string;
  // Where it is across the lanes, and what it spans along them.
  at: number;
  from: number;
  to: number;
}

export function uprightsOf(pieces: EdgePiece[], edge: string, axis: Axis): Upright[] {
  const cross = axis === "y" ? "x" : "y";
  return pieces
    .filter((piece) => piece.kind === "line" && piece.from[cross] === piece.to[cross])
    .map((piece) => ({
      edge,
      at: piece.from[cross],
      from: Math.min(piece.from[axis], piece.to[axis]),
      to: Math.max(piece.from[axis], piece.to[axis]),
    }));
}

// Where an edge runs across another's upright stretch, it's broken `gap`
// either side, so it reads as passing under: the upright one stays whole.
// Lines that join do so by their corners, which are left alone.
// How far short of a crossing line one passing under it stops, each side,
// in canvas pixels: where a corner there would start. Strokes keep their
// width on screen, so the line's round end, half its width, takes more of
// the canvas the further the map is zoomed out.
export const underGap = (cornerRadius: number, strokeWidth: number, zoom: number) =>
  cornerRadius + strokeWidth / 2 / zoom;

export function passUnder(
  pieces: EdgePiece[],
  edge: string,
  uprights: Upright[],
  gap: number,
  axis: Axis,
): EdgePiece[] {
  const cross = axis === "y" ? "x" : "y";
  return pieces.flatMap((piece): EdgePiece[] => {
    if (piece.kind !== "line" || piece.from[axis] !== piece.to[axis]) return [piece];
    const level = piece.from[axis];
    const forward = piece.to[cross] >= piece.from[cross];
    const [low, high] = forward
      ? [piece.from[cross], piece.to[cross]]
      : [piece.to[cross], piece.from[cross]];
    const breaks = uprights
      .filter(
        (u) =>
          u.edge !== edge &&
          u.at > low &&
          u.at < high &&
          u.from < level - 0.5 &&
          u.to > level + 0.5,
      )
      .map((u) => u.at)
      .sort((a, b) => a - b);
    if (breaks.length === 0) return [piece];
    const at = (crossVal: number): Point =>
      axis === "y" ? { x: crossVal, y: level } : { x: level, y: crossVal };
    const spans: [number, number][] = [];
    let start = low;
    for (const x of breaks) {
      if (x - gap > start) spans.push([start, x - gap]);
      start = Math.max(start, x + gap);
    }
    if (high > start) spans.push([start, high]);
    const lines = spans.map(([a, b]): EdgePiece =>
      forward ? { kind: "line", from: at(a), to: at(b) } : { kind: "line", from: at(b), to: at(a) },
    );
    return forward ? lines : lines.reverse();
  });
}

// Pieces as one path, lifting the pen wherever one doesn't start where the
// last ended.
export function piecesPath(pieces: EdgePiece[]) {
  const commands: string[] = [];
  let pen: Point | undefined;
  for (const piece of pieces) {
    if (!pen || pen.x !== piece.from.x || pen.y !== piece.from.y) {
      commands.push(`M ${piece.from.x} ${piece.from.y}`);
    }
    commands.push(pieceCommand(piece));
    pen = piece.to;
  }
  return commands.join(" ");
}

function pieceCommand(piece: EdgePiece) {
  return piece.kind === "line"
    ? `L ${piece.to.x} ${piece.to.y}`
    : `A ${piece.r} ${piece.r} 0 0 ${piece.sweep} ${piece.to.x} ${piece.to.y}`;
}

export function elbowPath(
  from: Point,
  to: Point,
  cornerRadius: number,
  stubPercent: number,
  axis: Axis,
  early = false,
) {
  const pieces = elbowPieces(from, to, cornerRadius, stubPercent, axis, early);
  return [`M ${from.x} ${from.y}`, ...pieces.map(pieceCommand)].join(" ");
}

// Several edges as one path with their shared stretches drawn once. Dashed
// lines that overlap out of step fill each other's gaps and read as solid;
// merging the overlaps keeps one dash pattern per stretch.
export function mergedPath(edges: EdgePiece[][]) {
  const runs = new Map<string, { vertical: boolean; at: number; spans: [number, number][] }>();
  const arcs = new Set<string>();
  for (const piece of edges.flat()) {
    if (piece.kind === "arc") {
      arcs.add(`M ${piece.from.x} ${piece.from.y} ${pieceCommand(piece)}`);
      continue;
    }
    const vertical = piece.from.x === piece.to.x;
    const at = vertical ? piece.from.x : piece.from.y;
    const [a, b] = vertical ? [piece.from.y, piece.to.y] : [piece.from.x, piece.to.x];
    const key = `${vertical ? "v" : "h"}${at.toFixed(2)}`;
    if (!runs.has(key)) runs.set(key, { vertical, at, spans: [] });
    runs.get(key)!.spans.push([Math.min(a, b), Math.max(a, b)]);
  }

  const parts: string[] = [];
  for (const { vertical, at, spans } of runs.values()) {
    spans.sort((p, q) => p[0] - q[0]);
    const merged: [number, number][] = [];
    for (const span of spans) {
      const last = merged.at(-1);
      if (last && span[0] <= last[1] + 0.01) last[1] = Math.max(last[1], span[1]);
      else merged.push([...span]);
    }
    for (const [a, b] of merged) {
      parts.push(vertical ? `M ${at} ${a} L ${at} ${b}` : `M ${a} ${at} L ${b} ${at}`);
    }
  }
  return [...parts, ...arcs].join(" ");
}
