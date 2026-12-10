import * as m from "motion/react-m";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

import { earthsOf, type WorkNode } from "@/data/works";
import type { Axis } from "@/lib/graph/layout";
import type { NodeArt } from "@/lib/graph/metrics";
import { useI18n } from "@/lib/i18n";
import { useWatched } from "@/lib/watched";

import { Logo } from "./logo";
import { Poster } from "./poster";
import { WatchedMark } from "./watched-mark";

export type NodeState = "selected" | "ancestor" | "dimmed" | "neutral";

const NODE_STATE_STYLE: Record<NodeState, { opacity: number; scale: number; grayscale: boolean }> =
  {
    selected: { opacity: 1, scale: 1, grayscale: false },
    ancestor: { opacity: 1, scale: 1, grayscale: false },
    neutral: { opacity: 1, scale: 1, grayscale: false },
    dimmed: { opacity: 0.15, scale: 0.85, grayscale: true },
  };

// How posters move to a new layout position.
const MOVE = { duration: 0.45, ease: [0.22, 1, 0.36, 1] } as const;

interface Props {
  work: WorkNode;
  // Center, in canvas pixels.
  x: number;
  y: number;
  state: NodeState;
  delay: number;
  onSelect: (id: string) => void;
  // Keyboard focus landed here (not a click): bring the poster into view.
  onKeyboardFocus: (id: string) => void;
  axis: Axis;
  hasIncoming: boolean;
  hasOutgoing: boolean;
  // Timelines: the work's group color, as a bar under the poster.
  markClass?: string;
  art: NodeArt;
  size: { width: number; height: number };
}

const NUB_CLASS = {
  y: {
    incoming:
      "absolute top-0 left-1/2 z-10 h-1 w-2 -translate-x-1/2 -translate-y-full rounded-t-full bg-nub",
    outgoing:
      "absolute bottom-0 left-1/2 z-10 h-1 w-2 -translate-x-1/2 translate-y-full rounded-b-full bg-nub",
  },
  x: {
    incoming:
      "absolute top-1/2 left-0 z-10 h-2 w-1 -translate-x-full -translate-y-1/2 rounded-l-full bg-nub",
    outgoing:
      "absolute top-1/2 right-0 z-10 h-2 w-1 translate-x-full -translate-y-1/2 rounded-r-full bg-nub",
  },
} as const;

export function GraphNode({
  work,
  x,
  y,
  state,
  delay,
  onSelect,
  onKeyboardFocus,
  axis,
  hasIncoming,
  hasOutgoing,
  markClass,
  art,
  size,
}: Props) {
  const style = NODE_STATE_STYLE[state];
  const nubClass = NUB_CLASS[axis];
  const { t, titleOf, earthLabel } = useI18n();
  const watched = useWatched().has(work.id);
  const title = titleOf(work);
  const earths = earthsOf(work);

  return (
    <m.button
      type="button"
      id={work.id}
      data-work-id={work.id}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(work.id);
      }}
      onFocus={(e) => {
        if (e.currentTarget.matches(":focus-visible")) onKeyboardFocus(work.id);
      }}
      className={`absolute rounded-thumb outline-none focus-visible:ring-4 focus-visible:ring-marquee focus-visible:ring-offset-2 focus-visible:ring-offset-canvas ${state === "selected" ? "shadow-[0_0_18px_2px_color-mix(in_oklab,var(--marquee)_55%,transparent)] ring-2 ring-marquee ring-offset-2 ring-offset-canvas" : ""}`}
      aria-pressed={state === "selected"}
      style={{
        left: 0,
        top: 0,
        width: size.width,
        height: size.height,
        translate: "-50% -50%",
      }}
      initial={false}
      animate={{
        x,
        y,
        opacity: style.opacity,
        scale: style.scale,
      }}
      transition={{
        // Moves by transform, so a layout change stays smooth.
        x: MOVE,
        y: MOVE,
        opacity: { duration: 0.3, delay },
        scale: { duration: 0.25, delay, ease: "easeOut" },
      }}
      whileHover={{ scale: style.scale * 1.05 }}
      whileTap={{ scale: style.scale * 0.97 }}
      aria-label={`${title}${earths.length > 1 ? ` (${earths.map(earthLabel).join(" / ")})` : ""}${watched ? t.watchedSuffix : ""}`}
      data-title={title}
    >
      {hasIncoming && <span aria-hidden className={nubClass.incoming} />}
      <div
        className={`relative size-full overflow-hidden rounded-thumb border border-border/70 shadow-[0_4px_10px_rgba(0,0,0,0.45)] ${style.grayscale ? "grayscale" : ""}`}
      >
        {art === "logo" ? <Logo work={work} /> : <Poster work={work} />}
      </div>
      {/* Selected: once the map has come to it, a ring of light spreads from the
          poster and fades, again every few seconds (see .select-ping). */}
      {state === "selected" && (
        <span
          key={`ping-${work.id}`}
          aria-hidden
          className="select-ping pointer-events-none absolute -inset-1 rounded-thumb text-marquee shadow-[0_0_14px_currentColor] ring-2 ring-marquee"
        />
      )}
      {watched && (
        // Under the poster's corner, clear of the picture (the franchise's
        // bar is under its middle).
        <WatchedMark
          className={`absolute right-0 -bottom-4.5 size-3 ${style.grayscale ? "grayscale" : ""}`}
        />
      )}
      {hasOutgoing && <span aria-hidden className={nubClass.outgoing} />}
      {markClass && (
        <span
          aria-hidden
          className={`absolute -bottom-2 left-1/2 h-1 w-8 -translate-x-1/2 rounded-full ${markClass}`}
        />
      )}
    </m.button>
  );
}

// The poster tooltip: one for the whole map, following whichever poster the
// pointer (or keyboard focus) is on, instead of a tooltip on each of the
// hundred-odd posters — which made every render of the map slow. It hides
// as soon as the map moves.
export function PosterTooltip() {
  const [tip, setTip] = useState<{ title: string; x: number; y: number } | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let current: HTMLElement | null = null;
    const show = (el: HTMLElement) => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const rect = el.getBoundingClientRect();
        setTip({ title: el.dataset.title ?? "", x: rect.left + rect.width / 2, y: rect.top });
      }, 250);
    };
    const hide = () => {
      clearTimeout(timer);
      current = null;
      setTip(null);
    };
    const onOver = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const el = (event.target as Element | null)?.closest<HTMLElement>("[data-title]") ?? null;
      if (el === current) return;
      current = el;
      if (el) show(el);
      else hide();
    };
    const onFocus = (event: FocusEvent) => {
      const el = (event.target as Element | null)?.closest<HTMLElement>("[data-title]");
      if (el?.matches(":focus-visible")) {
        current = el;
        show(el);
      }
    };
    document.addEventListener("pointerover", onOver);
    document.addEventListener("focusin", onFocus);
    document.addEventListener("focusout", hide);
    document.addEventListener("pointerdown", hide);
    document.addEventListener("wheel", hide, { passive: true });
    return () => {
      clearTimeout(timer);
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("focusin", onFocus);
      document.removeEventListener("focusout", hide);
      document.removeEventListener("pointerdown", hide);
      document.removeEventListener("wheel", hide);
    };
  }, []);
  if (!tip) return null;
  return createPortal(
    <div
      data-slot="tooltip-content"
      role="tooltip"
      style={{ left: tip.x, top: tip.y }}
      className="pointer-events-none fixed z-50 max-w-xs -translate-x-1/2 -translate-y-[calc(100%+6px)] animate-in rounded-item hud-glass px-3 py-1.5 text-xs text-card-foreground duration-150 fade-in-0 zoom-in-95"
    >
      {tip.title}
    </div>,
    document.body,
  );
}
