import { useEffect, useRef } from "react";
import { useTransformContext } from "react-zoom-pan-pinch";

import type { EarthId, Franchise } from "@/data/works";
import type { TimelineGrid } from "@/lib/graph/layout";

import { EarthTag, FranchiseTag } from "./medium-badge";

const LABEL_CLASS =
  "absolute rounded-full hud-glass px-2 py-0.5 font-mono text-xs font-medium text-card-foreground tabular-nums whitespace-nowrap";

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
            className={`${LABEL_CLASS} -translate-y-1/2`}
            style={{
              left: `calc(${screenX(x(year.x))} + 4px)`,
              // Just above the map while there's room, else along the top.
              top: `max(calc(var(--top, 0rem) + 20px), ${screenY(0)} + 20px)`,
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
            // staying at the left edge as the map pans.
            left: `max(24px, ${screenX(0)} + 24px)`,
            top: screenY(y(lane.top)),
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
