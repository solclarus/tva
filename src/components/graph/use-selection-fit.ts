import { useEffect, useRef } from "react";
import type { ReactZoomPanPinchRef } from "react-zoom-pan-pinch";

import { pointToPx, type GraphLayout } from "@/lib/graph/layout";
import { getRelatedDistances, type WorkGraph } from "@/lib/graph/relations";
import { fitBox } from "@/lib/graph/wheel-zoom";
import { motionMs } from "@/lib/motion";
import { BREAKPOINTS } from "@/lib/use-wide";

const PAD = 24;
const ANIMATION_MS = 450;

// Selecting a work zooms the map so it (with `withRelatives`, it and the
// works just before and after it) fits in the area the detail panel (top)
// and command bar (bottom) leave uncovered. It refits only when `fitKey`
// changes, i.e. when what's shown changes: the map re-renders
// on every zoom step, and refitting on those would undo the viewer's own
// zooming. The first fit (a shared link) jumps; later ones animate.
export function useSelectionFit({
  transformRef,
  fitKey,
  selectedId,
  withRelatives,
  graph,
  layout,
  canvas,
  node,
  scale,
}: {
  transformRef: React.RefObject<ReactZoomPanPinchRef | null>;
  fitKey: string | null;
  selectedId: string | null;
  withRelatives: boolean;
  graph: WorkGraph;
  layout: GraphLayout;
  canvas: { width: number; height: number };
  node: { width: number; height: number };
  scale: Record<"desktop" | "phone", { min: number; max: number }>;
}) {
  const lastFitKeyRef = useRef<string | null>(null);
  const hasFittedRef = useRef(false);

  useEffect(() => {
    if (fitKey === lastFitKeyRef.current) return;
    if (!selectedId) {
      lastFitKeyRef.current = fitKey;
      return;
    }
    const ids = withRelatives
      ? [selectedId, ...getRelatedDistances(selectedId, "immediate", graph).keys()]
      : [selectedId];
    const points = ids.map((id) => layout.positions.get(id)).filter((pos) => pos !== undefined);
    if (points.length === 0) return;
    const px = points.map((pos) => pointToPx(pos, canvas));
    const xs = px.map((p) => p.x);
    const ys = px.map((p) => p.y);
    const box = {
      left: Math.min(...xs) - node.width / 2 - PAD,
      right: Math.max(...xs) + node.width / 2 + PAD,
      top: Math.min(...ys) - node.height / 2 - PAD,
      bottom: Math.max(...ys) + node.height / 2 + PAD,
    };
    // A fit too big to show keeps the selection in sight.
    const selected = layout.positions.get(selectedId);
    const focus = selected && pointToPx(selected, canvas);
    const animationTime = hasFittedRef.current ? motionMs(ANIMATION_MS) : 0;

    // Two frames, so the library's ResizeObserver (which cancels in-flight
    // animations on resize) has already fired.
    let raf = 0;
    let tries = 0;
    const fit = () => {
      const wrapper = transformRef.current?.instance.wrapperComponent;
      // On a shared link the map may not be ready yet: try again on the
      // next frames rather than give up (and never fit).
      if (!wrapper || wrapper.clientWidth === 0) {
        if (tries++ < 60) raf = requestAnimationFrame(fit);
        return;
      }
      const viewport = { width: wrapper.clientWidth, height: wrapper.clientHeight };
      const phone = viewport.width < 640;
      const sidebar = viewport.width >= BREAKPOINTS.lg;
      const { min, max } = scale[phone ? "phone" : "desktop"];
      // Floating at the top, the card covers what its own height does
      // (folded, a bar; open, much of a phone), so the fit goes below it,
      // keeping at least 40% of the screen for the map; with no card, below
      // the bar along the top on the widest screens.
      const card = document.querySelector("[data-slot=detail-card]")?.getBoundingClientRect();
      const cardBottom =
        card && card.height > 0 ? card.bottom - wrapper.getBoundingClientRect().top + 12 : 0;
      // Below the bar of the screen's own controls on the widest screens
      // (its room is --top, in rem).
      const top = parseFloat(getComputedStyle(wrapper).getPropertyValue("--top")) || 0;
      const floor = (sidebar ? 32 : 24) + top * 16;
      const below = Math.min(
        Math.max(floor, cardBottom, selectedId ? (phone ? 120 : 150) : 0),
        viewport.height * 0.6 - 88,
      );
      const next = fitBox(
        box,
        viewport,
        {
          top: below,
          bottom: sidebar ? 24 : 88,
          left: 24,
          // The desktop zoom controls sit on the right.
          right: viewport.width >= BREAKPOINTS.md ? 96 : 24,
        },
        min,
        max,
        focus,
      );
      transformRef.current?.setTransform(next.x, next.y, next.scale, animationTime);
      // Only now is this fit done: one called off by a render in between
      // (which cancels the frames it waits on) is tried again.
      lastFitKeyRef.current = fitKey;
      hasFittedRef.current = true;
    };
    raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(fit);
    });
    return () => cancelAnimationFrame(raf);
  }, [transformRef, fitKey, selectedId, withRelatives, graph, layout, canvas, node, scale]);
}
