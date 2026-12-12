import { useEffect, useRef } from "react";
import { useTransformContext } from "react-zoom-pan-pinch";

import type { EarthId, Franchise } from "@/data/works";
import type { TimelineGrid } from "@/lib/graph/layout";

import { EarthTag, FranchiseTag } from "./medium-badge";

// The years are a ruler, not tags: bare figures along a strip across the
// top, each at its line, so they read apart from the lanes' tags.
const RULER_TOP = "calc(var(--top, 0rem) + 8px)";

// A timeline's years (along the top) and lanes (down the left, each its
// franchise's or Earth's tag), kept on screen while the map pans, at a size
// that reads at any zoom. They sit over the map rather than in it; the
// map's transform reaches them as CSS variables, so panning doesn't
// re-render them. Zoomed far out, only the decades are named.
export function TimelineLabels({
  grid,
  canvas,
}: {
  grid: TimelineGrid;
  canvas: { width: number; height: number };
}) {
  const ref = useRef<HTMLDivElement>(null);
  const zoom = useTransformContext();

  useEffect(() => {
    const apply = ({ positionX, positionY, scale }: typeof zoom.state) => {
      const style = ref.current?.style;
      style?.setProperty("--tx", `${positionX}px`);
      style?.setProperty("--ty", `${positionY}px`);
      style?.setProperty("--s", String(scale));
    };
    apply(zoom.state);
    return zoom.onChange((context) => apply(context.instance.state));
  }, [zoom]);

  // Canvas pixels to screen pixels, along each axis.
  const screenX = (px: number) => `calc(var(--tx) + ${px}px * var(--s))`;
  const screenY = (px: number) => `calc(var(--ty) + ${px}px * var(--s))`;
  const x = (percent: number) => (percent * canvas.width) / 100;
  const y = (percent: number) => (percent * canvas.height) / 100;

  return (
    <div
      ref={ref}
      aria-hidden
      className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
      style={{ "--tx": "0px", "--ty": "0px", "--s": "1" } as React.CSSProperties}
    >
      <div
        className="absolute inset-x-0 h-8 border-b border-tint/10 bg-background/75 backdrop-blur-sm"
        style={{ top: RULER_TOP }}
      />
      {grid.years.map((year, i) => {
        // Named at its start, just right of its line, where its label fits
        // on screen: in its own year, clear of the year before's. A decade
        // is always named.
        const wide = (percent: number) =>
          `clamp(0, calc((${x(percent)}px * var(--s) - 52px) / 8px), 1)`;
        const before = grid.years[i - 1];
        return (
          <span
            key={year.year}
            className={`absolute flex h-8 items-end border-l pb-1.5 pl-1 font-mono text-xs/none whitespace-nowrap tabular-nums ${year.year % 10 === 0 ? "border-tint/40 text-foreground" : "border-tint/16 text-muted-foreground"}`}
            style={{
              left: screenX(x(year.x)),
              top: RULER_TOP,
              // Too narrow to name every year: the decades alone.
              opacity:
                year.year % 10 === 0
                  ? 1
                  : `calc(${wide(year.width)} * ${
                      before?.year !== undefined && before.year % 10 === 0 ? wide(before.width) : 1
                    })`,
            }}
          >
            {year.year}
          </span>
        );
      })}
      {grid.lanes.map((lane) => (
        <span
          key={lane.key}
          className="absolute -translate-y-1/2"
          style={{
            // On its lane's top edge, as the connections map names its frames,
            // staying at the left edge as the map pans; never up among the
            // years' labels: a lane whose top has gone above them keeps its
            // name just under them, until its own foot comes up too.
            left: `max(24px, ${screenX(0)} + 24px)`,
            top: `min(${screenY(y(lane.bottom))} - 24px, max(calc(var(--top, 0rem) + 52px), ${screenY(y(lane.top))}))`,
          }}
        >
          {grid.by === "franchise" ? (
            <FranchiseTag
              franchise={lane.key as Franchise}
              className="bg-background/80 backdrop-blur-sm"
            />
          ) : (
            <EarthTag earth={lane.key as EarthId} className="bg-background/80 backdrop-blur-sm" />
          )}
        </span>
      ))}
    </div>
  );
}
