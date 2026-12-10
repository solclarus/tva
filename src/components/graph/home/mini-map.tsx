import { Map as MapIcon } from "lucide-react";
import { useEffect, useMemo, useRef } from "react";
import {
  TransformComponent,
  TransformWrapper,
  type ReactZoomPanPinchRef,
} from "react-zoom-pan-pinch";

import { MEDIA, WORKS } from "@/data/works";
import type { Grouping } from "@/lib/graph/groups";
import { canvasSize, computeLayout, pointToPx } from "@/lib/graph/layout";
import { graphForView } from "@/lib/graph/relations";
import { useI18n } from "@/lib/i18n";
import { motionMs } from "@/lib/motion";
import { useCycle } from "@/lib/use-cycle";
import { useSize } from "@/lib/use-size";
import { cn } from "@/lib/utils";

import { Poster } from "../poster";
import { FOCUS, OpenCue } from "./shared";

// The MCU's part of the map, as laid out there: home's preview of it keeps
// to the MCU, which reads at a glance where every franchise wouldn't.
const MAP_GROUPING: Grouping = { by: "franchise", visible: new Set(["mcu"]) };

const mapLayout = () => {
  const graph = graphForView(MEDIA, MAP_GROUPING);
  const layout = computeLayout("recommended", MAP_GROUPING, graph, "poster");
  return { graph, layout, canvas: canvasSize(layout) };
};

// How large the map's posters are drawn here at first, against the map's
// own.
const MAP_SCALE = 0.45;

const MAP_FOCUS_Y = 0.5;

const AVENGERS = WORKS.find((w) => w.thread === "avengers");

const MAP_MASK = {
  maskImage:
    "linear-gradient(to right, transparent, black 8%, black 92%, transparent), linear-gradient(to bottom, transparent, black 8%, black 80%, transparent)",
  maskComposite: "intersect",
  WebkitMaskComposite: "source-in",
} as const;

// What the map shows on its own, one after another: the works the most
// lines meet, in the order they come, each lit with what's before and
// after it.
const SHOW_MS = 3600;

// The whole preview is one way into the map, at the work it shows.
export function MiniMap({
  watched,
  selectedId,
  onOpen,
  onShowing,
}: {
  watched: ReadonlySet<string>;
  selectedId: string | null;
  onOpen: (id: string | null) => void;
  // Told the work it's showing, for the globe beneath to follow.
  onShowing?: (id: string | null) => void;
}) {
  const { t, titleOf } = useI18n();
  const { graph, layout, canvas } = useMemo(() => mapLayout(), []);
  const shows = useMemo(() => {
    const degree = (id: string) =>
      (graph.incoming.get(id)?.length ?? 0) + (graph.outgoing.get(id)?.length ?? 0);
    return graph.works
      .filter((w) => layout.positions.has(w.id))
      .sort((a, b) => degree(b.id) - degree(a.id))
      .slice(0, 8)
      .sort((a, b) => layout.positions.get(a.id)!.y - layout.positions.get(b.id)!.y);
  }, [graph, layout]);
  const index = useCycle(shows.length, SHOW_MS, selectedId === null);
  const showing = selectedId === null ? shows[index] : undefined;
  // The open card's work, or else the one being shown.
  const focusId = selectedId ?? showing?.id ?? null;
  const showingId = showing?.id ?? null;
  useEffect(() => onShowing?.(showingId), [showingId, onShowing]);
  const ref = useRef<HTMLDivElement>(null);
  const size = useSize(ref);
  const transform = useRef<ReactZoomPanPinchRef | null>(null);
  const related = new Set(
    focusId
      ? [focusId, ...(graph.incoming.get(focusId) ?? []), ...(graph.outgoing.get(focusId) ?? [])]
      : [],
  );
  const { width: w, height: h } = layout.metrics.node;
  const at = (id: string) => {
    const point = layout.positions.get(id);
    return point && pointToPx(point, canvas);
  };
  const opening = (AVENGERS && at(AVENGERS.id)) || { x: canvas.width / 2, y: canvas.height / 2 };
  useEffect(() => {
    const ref = transform.current;
    const point = focusId ? layout.positions.get(focusId) : undefined;
    if (!ref || !point || size.width === 0) return;
    const { x, y } = pointToPx(point, canvas);
    const { scale } = ref.instance.state;
    // Drifting from one shown work to the next is slower than following a card.
    const ms = motionMs(selectedId ? 450 : 1100);
    ref.setTransform(
      size.width / 2 - x * scale,
      size.height / 2 - y * scale,
      scale,
      ms,
      "easeInOutCubic",
    );
  }, [focusId, selectedId, layout, canvas, size.width, size.height]);
  const works = graph.works.flatMap((work) => {
    const p = at(work.id);
    return p ? [{ work, ...p }] : [];
  });
  const edges = graph.edges.flatMap((edge) => {
    const from = at(edge.from);
    const to = at(edge.to);
    return from && to ? [{ kind: edge.kind, from, to, fromId: edge.from, toId: edge.to }] : [];
  });

  return (
    // A picture of the map that moves on its own; pressing it anywhere
    // opens the real one. A computer's alone: on a phone the bar's Works
    // shows the map.
    <div className="absolute -inset-x-6 top-10 bottom-[36%] hidden lg:block xl:-inset-x-8">
      <button
        type="button"
        onClick={() => onOpen(focusId)}
        className={cn("group absolute inset-0 cursor-pointer rounded-surface", FOCUS)}
      >
        <div
          ref={ref}
          style={MAP_MASK}
          aria-hidden
          className="pointer-events-none absolute inset-0 transition-[filter] duration-300 group-hover:brightness-125"
        >
          {size.width > 0 && (
            <TransformWrapper
              minScale={0.15}
              maxScale={1.2}
              initialScale={MAP_SCALE}
              onInit={(ref) => {
                transform.current = ref;
              }}
              initialPositionX={size.width / 2 - opening.x * MAP_SCALE}
              initialPositionY={size.height * MAP_FOCUS_Y - opening.y * MAP_SCALE}
              limitToBounds={false}
              centerOnInit={false}
              panning={{ disabled: true }}
              wheel={{ disabled: true }}
              pinch={{ disabled: true }}
              doubleClick={{ disabled: true }}
            >
              <TransformComponent wrapperClass="!size-full" contentClass="!items-start">
                <div className="relative" style={{ width: canvas.width, height: canvas.height }}>
                  <svg
                    width={canvas.width}
                    height={canvas.height}
                    className="absolute inset-0 text-foreground"
                  >
                    {edges.map(({ fromId, toId, from, to, kind }) => {
                      const lit = focusId !== null && (fromId === focusId || toId === focusId);
                      const seen = watched.has(fromId) && watched.has(toId);
                      const y1 = from.y + h / 2;
                      const y2 = to.y - h / 2;
                      const mid = (y1 + y2) / 2;
                      return (
                        <path
                          key={`${fromId}-${toId}`}
                          d={
                            y2 > y1
                              ? `M${from.x} ${y1}V${mid}H${to.x}V${y2}`
                              : `M${from.x} ${y1}L${to.x} ${y2}`
                          }
                          fill="none"
                          stroke={lit ? "var(--ember)" : seen ? "var(--marquee)" : "currentColor"}
                          strokeOpacity={lit ? 0.95 : seen ? 0.6 : 0.16}
                          strokeWidth={lit ? 4 : 2.5}
                          strokeDasharray={kind === "reference" ? "8 8" : undefined}
                          className="transition-[stroke,stroke-opacity,stroke-width] duration-500"
                        />
                      );
                    })}
                  </svg>
                  {works.map(({ work, x, y }) => {
                    const seen = watched.has(work.id);
                    const focused = work.id === focusId;
                    const near = related.has(work.id);
                    return (
                      <div
                        key={work.id}
                        className={cn(
                          "absolute overflow-hidden rounded-thumb ring-1 transition-[opacity,box-shadow] duration-500",
                          focused
                            ? "opacity-100 shadow-[0_0_24px_var(--marquee)] ring-4 ring-marquee"
                            : near
                              ? "opacity-100 ring-2 ring-marquee"
                              : focusId
                                ? "opacity-25 ring-tint/15"
                                : seen
                                  ? "opacity-100 ring-2 ring-marquee/70"
                                  : "opacity-40 ring-tint/20",
                        )}
                        style={{ left: x - w / 2, top: y - h / 2, width: w, height: h }}
                      >
                        <Poster work={work} compact />
                      </div>
                    );
                  })}
                </div>
              </TransformComponent>
            </TransformWrapper>
          )}
        </div>
        <span className="pointer-events-none absolute top-5 right-6 xl:right-8">
          <OpenCue icon={MapIcon}>{t.homeOpenMap}</OpenCue>
        </span>
      </button>
      {showing && (
        // What's lit, named; keyed, so each fades in with its work. Outside
        // the button, which is named by its cue alone. Beside the cue where
        // the column is wide, under it where it isn't.
        <span
          key={showing.id}
          className="pointer-events-none absolute top-5 left-6 inline-flex max-w-[calc(100%-19rem)] animate-in items-center gap-1.5 rounded-full bg-background/60 px-2.5 py-1 text-xs text-muted-foreground backdrop-blur fade-in max-2xl:top-16 max-2xl:max-w-[calc(100%-3rem)] xl:left-8"
        >
          <span className="size-1.5 shrink-0 rounded-full bg-marquee shadow-[0_0_6px_var(--marquee)]" />
          <span className="truncate">{t.homeMapShows(titleOf(showing))}</span>
        </span>
      )}
    </div>
  );
}
