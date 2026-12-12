// Desktop wheel input, map-app style: scrolling pans, pinching zooms.
// Trackpad pinches arrive as ctrl+wheel, and so does ctrl+mouse wheel.
// The library's wheel zoom is additive (the same step at 20% and 150%) and
// rubber-bands past the limits; this scales multiplicatively and stops at
// them. Touch gestures are left to the library.

export function isZoomGesture(event: { ctrlKey: boolean; metaKey: boolean }): boolean {
  return event.ctrlKey || event.metaKey;
}

// Per pixel of deltaY. Pinch deltas are small and continuous (~1.04x per
// event); the cap holds a ctrl+mouse notch (~100px) to ~1.2x.
const PINCH_GAIN = 0.01;
const MAX_ZOOM_DELTA_PX = 20;
const LINE_PX = 16;
const PAGE_PX = 800;

export interface WheelInput {
  deltaX: number;
  deltaY: number;
  deltaMode: number;
  shiftKey: boolean;
}

function toPixels(delta: number, deltaMode: number) {
  return delta * (deltaMode === 1 ? LINE_PX : deltaMode === 2 ? PAGE_PX : 1);
}

export function wheelZoomFactor({ deltaY, deltaMode }: WheelInput): number {
  const px = toPixels(deltaY, deltaMode);
  const clamped = Math.max(-MAX_ZOOM_DELTA_PX, Math.min(MAX_ZOOM_DELTA_PX, px));
  return Math.exp(-clamped * PINCH_GAIN);
}

// Screen pixels to move the content by. Shift turns a vertical mouse wheel
// sideways (macOS already does this itself, reporting deltaX).
export function wheelPanDelta({ deltaX, deltaY, deltaMode, shiftKey }: WheelInput) {
  const x = toPixels(deltaX, deltaMode);
  const y = toPixels(deltaY, deltaMode);
  return shiftKey && x === 0 ? { x: -y, y: 0 } : { x: -x, y: -y };
}

export interface TransformState {
  x: number;
  y: number;
  scale: number;
}

// Keeps the content point under `point` (wrapper pixels) fixed on screen.
export function zoomAround(
  state: TransformState,
  factor: number,
  point: { x: number; y: number },
  minScale: number,
  maxScale: number,
): TransformState {
  const scale = Math.max(minScale, Math.min(maxScale, state.scale * factor));
  const ratio = scale / state.scale;
  return {
    x: point.x - (point.x - state.x) * ratio,
    y: point.y - (point.y - state.y) * ratio,
    scale,
  };
}

export interface Size {
  width: number;
  height: number;
}

// Keeps the content covering at least half the viewport on each axis, so
// the map can't be scrolled out of sight: an edge may come in no further
// than the viewport's center.
export function clampPan(
  state: TransformState,
  content: Size,
  viewport: Size,
  // How far an edge may come in from the viewport's: by default to its
  // middle (so a selection can be brought clear of the panels); a timeline
  // keeps its edges near the viewport's, and sits in the middle when it's
  // smaller.
  slack?: number,
): TransformState {
  const clampAxis = (pos: number, contentSpan: number, viewportSpan: number) => {
    const span = contentSpan * state.scale;
    const reach = slack ?? viewportSpan / 2;
    const least = viewportSpan - reach - span;
    if (least > reach) return (viewportSpan - span) / 2;
    return Math.min(reach, Math.max(least, pos));
  };
  return {
    x: clampAxis(state.x, content.width, viewport.width),
    y: clampAxis(state.y, content.height, viewport.height),
    scale: state.scale,
  };
}

export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

// Fits `box` (unscaled content pixels) into the viewport less `insets` (the
// bars and panels over it), centered there. Capped at `maxScale` so a work
// with few relatives isn't blown up. Where `minScale` keeps the box from
// fitting, the view slides along it to keep `focus` in sight, as near the
// middle as the box allows.
export function fitBox(
  box: Box,
  viewport: Size,
  insets: Box,
  minScale: number,
  maxScale: number,
  focus?: { x: number; y: number },
): TransformState {
  const width = Math.max(1, viewport.width - insets.left - insets.right);
  const height = Math.max(1, viewport.height - insets.top - insets.bottom);
  const scale = Math.max(
    minScale,
    Math.min(
      maxScale,
      width / Math.max(1, box.right - box.left),
      height / Math.max(1, box.bottom - box.top),
    ),
  );
  const centerOn = (from: number, to: number, span: number, at: number | undefined) => {
    const half = span / scale / 2;
    if (at === undefined || to - from <= 2 * half) return (from + to) / 2;
    return Math.min(to - half, Math.max(from + half, at));
  };
  const centerX = centerOn(box.left, box.right, width, focus?.x);
  const centerY = centerOn(box.top, box.bottom, height, focus?.y);
  return {
    x: insets.left + width / 2 - centerX * scale,
    y: insets.top + height / 2 - centerY * scale,
    scale,
  };
}
