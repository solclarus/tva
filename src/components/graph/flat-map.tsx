import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import {
  TransformComponent,
  TransformWrapper,
  type ReactZoomPanPinchRef,
} from "react-zoom-pan-pinch";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import land110m from "world-atlas/land-110m.json";

import { CITIES, placeParts, type CityId, type Spot } from "@/data/locations";
import { SHORES } from "@/data/shores";
import { WORK_BY_ID } from "@/lib/graph/relations";
import { zoomAround } from "@/lib/graph/wheel-zoom";
import { useI18n } from "@/lib/i18n";
import { motionMs } from "@/lib/motion";
import { cn } from "@/lib/utils";
import {
  around,
  cityRect,
  HEIGHT,
  labelOffset,
  pathOf,
  placeLabels,
  project,
  shoreOf,
  SOUTH,
  WIDTH,
  type Rect,
} from "@/lib/world-plane";

import type { Room } from "./character-map";
import { attachDesktopInput, keepInView } from "./desktop-input";
import { earthColor } from "./earth-colors";
import { RINGS } from "./globe";
import { useTapAway } from "./use-tap-away";
import { WorkThumb } from "./work-thumb";
import { ZoomFab } from "./zoom-fab";

type Land = Topology<{ land: GeometryCollection }>;
// The land as paths on the plane, one to each piece of it, so that a piece
// off the screen costs nothing to draw.
function landPaths(topology: Land): string[] {
  return (
    feature(topology, topology.objects.land)
      .features.flatMap(({ geometry: g }) =>
        g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : [],
      )
      // Antarctica is off the map.
      .filter(([outline]) => outline.every(([, lat]) => lat > SOUTH))
      .map((rings) => pathOf(rings as [number, number][][]))
  );
}
const COARSE = landPaths(land110m as unknown as Land);

const CITY_IDS = Object.keys(CITIES) as CityId[];
const CITY_RECTS = Object.fromEntries(CITY_IDS.map((id) => [id, cityRect(id)])) as Record<
  CityId,
  Rect
>;
// A city's own shore covers a rectangle of the plane; the world's coarser
// land is cut away there (a little inside its edge, where the two meet).
const SHORE = Object.fromEntries(
  CITY_IDS.map((id) => {
    const { box, path } = shoreOf(SHORES[id]);
    const inset = box.width * 0.004;
    return [
      id,
      {
        path,
        box: {
          x: box.x + inset,
          y: box.y + inset,
          width: box.width - inset * 2,
          height: box.height - inset * 2,
        },
      },
    ];
  }),
) as Record<CityId, { path: string; box: Rect }>;

// How much of the world is across the screen, in degrees of longitude:
// under these, the finer coast is drawn, a city's own shore, and pictures.
const FINE_UNDER = 100;
const SHORE_UNDER = 6;
// Closer than this, a place's label has its works' pictures too, where
// there's room for them.
const ART_UNDER = 40;
// How many of them, at most.
const ART = 4;

// The lines of longitude and latitude, every fifteen degrees.
const GRID = [
  ...Array.from({ length: 23 }, (_, i) => (i + 1) * 15 - 180).map((lon) => {
    const { x } = project(0, lon);
    return `M${x} 0V${HEIGHT}`;
  }),
  ...[-45, -30, -15, 0, 15, 30, 45, 60, 75].map((lat) => `M0 ${project(lat, 0).y}H${WIDTH}`),
].join("");
// The land's dots, this far apart on the screen at any scale.
const DOTS = 5;
// A city's parts show in place of its one pin from this share of the scale
// its close view has.
const PARTS_FROM = 0.3;
// The closest look: this many times a city's close view.
const CLOSEST = 6;

// Where the map can be sent: the whole world, a city, or some places.
export type Sight = "map" | CityId | ReadonlyArray<{ lat: number; lon: number }>;
export interface FlatMapHandle {
  show: (sight: Sight) => void;
}

// The world laid flat, from all of it down to a city's streets' width, as
// the globe's hologram unrolled: land as a field of dots inside a fine
// coast, the grid's lines, and every place a point of light in its Earth's
// color, with a fine ring in the color of each further Earth it's on. The places keep their size as the
// map zooms, so zooming in parts those that crowd; a city with parts of
// its own is one pin until it's near.
export function FlatMap({
  ref,
  spots,
  cityPins,
  screen,
  room,
  open,
  marked,
  picked,
  onPick,
  onTapAway,
  onAt,
}: {
  ref: React.Ref<FlatMapHandle>;
  // Every place, a city's parts each on their own; and those cities as one.
  spots: Spot[];
  cityPins: Spot[];
  screen: { width: number; height: number };
  room: Room;
  // What it opens on.
  open: Sight;
  // The selected work's places.
  marked: ReadonlySet<string>;
  picked: string | null;
  onPick: (key: string) => void;
  onTapAway: () => void;
  // Told where it's looking, as that changes: a city close up, or the map.
  onAt: (at: "map" | CityId) => void;
}) {
  const { locale } = useI18n();
  const ja = locale === "ja";
  const width = screen.width - room.left - room.right;
  const height = screen.height - room.top - room.bottom;

  // The scale and place that fit a rectangle of the plane in the room.
  const framing = (rect: Rect, most = Infinity) => {
    const scale = Math.min(most, width / rect.width, height / rect.height);
    return {
      scale,
      x: room.left + width / 2 - (rect.x + rect.width / 2) * scale,
      y: room.top + height / 2 - (rect.y + rect.height / 2) * scale,
    };
  };
  const whole = framing({ x: 0, y: 0, width: WIDTH, height: HEIGHT });
  const cityScale = (city: CityId) => framing(CITY_RECTS[city]).scale;
  // No further out than the whole world, which fits the room.
  const minScale = whole.scale;
  const maxScale = Math.max(...CITY_IDS.map(cityScale)) * CLOSEST;
  const framingOf = (sight: Sight) => {
    if (sight === "map") return whole;
    if (typeof sight === "string") return framing(CITY_RECTS[sight]);
    // Some places: all of them in sight with room about them; one alone, or
    // those of one city, no closer than its close view.
    const rect = around(sight, 0.25);
    return framing(rect, Math.max(...CITY_IDS.map(cityScale)));
  };
  const [start] = useState(() => framingOf(open));

  // What the scale shows: redrawn only when one of these changes, not on
  // every step of a zoom.
  const levelOf = (scale: number) => {
    const across = (screen.width / (scale * WIDTH)) * 360;
    return {
      fine: across < FINE_UNDER,
      shores: across < SHORE_UNDER,
      art: across < ART_UNDER,
      parts: CITY_IDS.filter((id) => scale >= cityScale(id) * PARTS_FROM).join(),
    };
  };
  const [level, setLevel] = useState(() => levelOf(start.scale));
  // What the zoom buttons show: how many times the whole world, to two
  // figures, so a zoom redraws them only now and then.
  const gaugeOf = (scale: number) => {
    const times = Math.max(1, scale / whole.scale);
    const step = 10 ** Math.max(0, Math.floor(Math.log10(times)) - 1);
    const ends = scale <= minScale * 1.001 ? "<" : scale >= maxScale * 0.999 ? ">" : "";
    return `×${Math.round(times / step) * step}${ends}`;
  };
  const [gauge, setGauge] = useState(() => gaugeOf(start.scale));
  // The finer coast is heavy: fetched the first time the map is that close.
  const [fine, setFine] = useState<string[] | null>(null);
  useEffect(() => {
    if (!level.fine || fine) return;
    let gone = false;
    void import("world-atlas/land-50m.json").then((module) => {
      if (!gone) setFine(landPaths(module.default as unknown as Land));
    });
    return () => {
      gone = true;
    };
  }, [level.fine, fine]);

  const parts = new Set(level.parts.split(","));
  const shown = [
    ...spots.filter((spot) => !spot.city || parts.has(spot.city)),
    ...cityPins.filter((pin) => !parts.has(pin.city!)),
  ];
  // What's picked first, then the busiest: their labels are placed first.
  const first = (key: string) => Number(key === picked) * 2 + Number(marked.has(key));
  const ordered = shown
    .map((spot) => ({ spot, ...project(spot.lat, spot.lon) }))
    .sort(
      (a, b) => first(b.spot.key) - first(a.spot.key) || b.spot.works.length - a.spot.works.length,
    );

  const transform = useRef<ReactZoomPanPinchRef>(null);
  const layer = useRef<HTMLDivElement>(null);
  const land = useRef<SVGGElement>(null);
  const dots = useRef<SVGPatternElement>(null);
  const arranged = useRef(0);
  // Everything is drawn at the screen's own scale, over the (empty) sheet
  // the gestures move: scaling a drawing hundreds of times would blur it.
  // The land is moved as one; each place is put where it now falls, and,
  // when the scale has changed, each label stood where it covers nothing.
  const draw = (state: { x: number; y: number; scale: number }) => {
    const el = layer.current;
    if (!el) return;
    const { x, y, scale } = state;
    el.style.transform = `scale(${1 / scale}) translate(${-x}px, ${-y}px)`;
    land.current?.setAttribute("transform", `translate(${x} ${y}) scale(${scale})`);
    dots.current?.setAttribute("patternTransform", `scale(${1 / scale})`);
    const pins = [...el.querySelectorAll<HTMLElement>("[data-place-pin]")];
    const at = pins.map((pin) => ({
      x: Number(pin.dataset.x) * scale + x,
      y: Number(pin.dataset.y) * scale + y,
    }));
    pins.forEach((pin, i) => {
      pin.style.transform = `translate(${at[i].x}px, ${at[i].y}px)`;
    });
    if (arranged.current === scale) return;
    arranged.current = scale;
    const labels = pins.map((pin) => pin.querySelector<HTMLElement>("[data-label]")!);
    // Each label measured twice, with its works' pictures and without: all
    // of one, then all of the other, so the page is laid out only twice.
    const art = labels.map((label) => label.querySelector<HTMLElement>("[data-art]"));
    const show = (on: boolean) => art.forEach((el) => el && (el.style.display = on ? "" : "none"));
    show(true);
    const large = labels.map((label) => ({ width: label.offsetWidth, height: label.offsetHeight }));
    show(false);
    const boxes = pins.map((_, i) => ({
      ...at[i],
      width: labels[i].offsetWidth,
      height: labels[i].offsetHeight,
      large: art[i] ? large[i] : undefined,
    }));
    // What's clear of the bars along the top and the foot.
    const bounds = {
      left: 4,
      right: screen.width - 4,
      top: room.top - 8,
      bottom: screen.height - room.bottom + 8,
    };
    placeLabels(boxes, bounds).forEach((placed, n) => {
      const label = labels[n];
      label.style.visibility = placed ? "visible" : "hidden";
      if (!placed) return;
      if (placed.large) art[n]!.style.display = "";
      const size = placed.large ? large[n] : boxes[n];
      const offset = labelOffset(placed.side, size.width, size.height);
      label.style.transform = `translate(${offset.x}px, ${offset.y}px)`;
    });
  };
  const current = () => {
    const state = transform.current?.instance.state;
    return state
      ? { x: state.positionX, y: state.positionY, scale: state.scale }
      : { x: start.x, y: start.y, scale: start.scale };
  };
  // After every render: the places shown, their faces or the screen may
  // have changed, so the labels are stood again.
  useLayoutEffect(() => {
    arranged.current = 0;
    draw(current());
  });

  // Where it's looking: a city, once its close view fills enough of the
  // screen and holds the middle of it.
  const lookingAt = ({ x, y, scale }: { x: number; y: number; scale: number }) => {
    const middle = {
      x: (room.left + width / 2 - x) / scale,
      y: (room.top + height / 2 - y) / scale,
    };
    return (
      CITY_IDS.find((id) => {
        const rect = CITY_RECTS[id];
        return (
          scale >= cityScale(id) * PARTS_FROM &&
          middle.x >= rect.x &&
          middle.x <= rect.x + rect.width &&
          middle.y >= rect.y &&
          middle.y <= rect.y + rect.height
        );
      }) ?? "map"
    );
  };
  const at = useRef<"map" | CityId | null>(null);
  const moved = (state: { x: number; y: number; scale: number }) => {
    draw(state);
    const next = levelOf(state.scale);
    setLevel((prev) =>
      prev.fine === next.fine &&
      prev.shores === next.shores &&
      prev.art === next.art &&
      prev.parts === next.parts
        ? prev
        : next,
    );
    const now = lookingAt(state);
    if (now !== at.current) {
      at.current = now;
      onAt(now);
    }
  };

  const go = (to: { x: number; y: number; scale: number }, ms: number) =>
    transform.current?.setTransform(to.x, to.y, to.scale, motionMs(ms));
  useImperativeHandle(ref, () => ({ show: (sight) => go(framingOf(sight), 500) }));
  const zoomBy = (factor: number) => {
    const middle = { x: room.left + width / 2, y: room.top + height / 2 };
    go(zoomAround(current(), factor, middle, minScale, maxScale), 200);
  };

  const tapAway = useTapAway(onTapAway);
  const shoresShown = level.shores ? CITY_IDS : [];

  return (
    <TransformWrapper
      key={`${Math.round(width)}-${Math.round(height)}`}
      ref={transform}
      initialScale={start.scale}
      initialPositionX={start.x}
      initialPositionY={start.y}
      minScale={minScale}
      maxScale={maxScale}
      limitToBounds={false}
      doubleClick={{ disabled: true }}
      // Desktop wheel and trackpad input is handled by attachDesktopInput,
      // as on the works map.
      wheel={{ disabled: true }}
      pinch={{ step: 5 }}
      onTransform={(_ref, state) => {
        moved({ x: state.positionX, y: state.positionY, scale: state.scale });
        setGauge(gaugeOf(state.scale));
      }}
      onPanningStop={(ref) => {
        const { positionX: x, positionY: y, scale } = ref.instance.state;
        const next = keepInView(ref, { x, y, scale });
        if (next.x !== x || next.y !== y) ref.setTransform(next.x, next.y, scale, motionMs(200));
        // Other places are in sight now: their labels are stood again.
        arranged.current = 0;
        draw({ x: next.x, y: next.y, scale });
      }}
      onInit={(ref) => {
        attachDesktopInput(ref, { minScale, maxScale });
        moved(current());
      }}
    >
      <TransformComponent
        wrapperStyle={{ width: "100%", height: "100dvh" }}
        contentStyle={{ width: WIDTH, height: HEIGHT }}
      >
        <div
          {...tapAway}
          ref={layer}
          className="absolute top-0 left-0 origin-top-left text-marquee"
          style={{ width: screen.width, height: screen.height }}
        >
          <svg aria-hidden width={screen.width} height={screen.height} className="absolute inset-0">
            <defs>
              <pattern
                ref={dots}
                id="land-dots"
                width={DOTS}
                height={DOTS}
                patternUnits="userSpaceOnUse"
              >
                <circle cx={DOTS / 2} cy={DOTS / 2} r={0.75} fill="currentColor" />
              </pattern>
              {/* The world's land, but for where a city's own shore is drawn. */}
              <clipPath id="coarse-land">
                <path
                  clipRule="evenodd"
                  d={`M${-WIDTH} 0H${WIDTH * 2}V${HEIGHT}H${-WIDTH}Z${shoresShown
                    .map((id) => SHORE[id].box)
                    .map((r) => `M${r.x} ${r.y}h${r.width}v${r.height}h${-r.width}Z`)
                    .join("")}`}
                />
              </clipPath>
              {CITY_IDS.map((id) => (
                <clipPath key={id} id={`shore-${id}`}>
                  <rect {...SHORE[id].box} />
                </clipPath>
              ))}
            </defs>
            <g
              ref={land}
              fill="url(#land-dots)"
              fillOpacity={0.55}
              stroke="currentColor"
              strokeOpacity={0.5}
              strokeWidth={0.75}
            >
              {/* Drawn three times, so the world goes on past its east and
                  west rather than end. */}
              {[-WIDTH, 0, WIDTH].map((shift) => (
                <g key={shift} transform={`translate(${shift})`}>
                  <path
                    d={GRID}
                    fill="none"
                    strokeOpacity={0.1}
                    strokeWidth={1}
                    vectorEffect="non-scaling-stroke"
                  />
                  <g clipPath="url(#coarse-land)">
                    {((level.fine && fine) || COARSE).map((d, i) => (
                      <path key={i} d={d} fillRule="evenodd" vectorEffect="non-scaling-stroke" />
                    ))}
                  </g>
                </g>
              ))}
              {shoresShown.map((id) => (
                <path
                  key={id}
                  d={SHORE[id].path}
                  clipPath={`url(#shore-${id})`}
                  fillRule="evenodd"
                  vectorEffect="non-scaling-stroke"
                />
              ))}
            </g>
          </svg>
          {ordered.map(({ spot, x, y }, i) => {
            const { name } = placeParts(spot, ja);
            const on = spot.key === picked || marked.has(spot.key);
            const dim = marked.size > 0 && !on;
            return (
              <button
                key={spot.key}
                type="button"
                data-place-pin
                data-x={x}
                data-y={y}
                aria-label={name}
                aria-pressed={spot.key === picked}
                onClick={(event) => {
                  event.stopPropagation();
                  onPick(spot.key);
                }}
                className={cn(
                  "group absolute top-0 left-0 size-0 focus-visible:outline-none",
                  dim && "opacity-40",
                )}
                style={{ zIndex: ordered.length - i }}
              >
                {/* As on the globe: a point of light, ringed when it's one
                    of what's selected, a fictional place's ring dashed. */}
                <span className="absolute -top-3 -left-3 flex size-6 items-center justify-center rounded-full group-focus-visible:ring-2 group-focus-visible:ring-current">
                  {spot.key === picked && (
                    <span
                      aria-hidden
                      className="select-ping pointer-events-none absolute inset-0 rounded-full shadow-[0_0_10px_currentColor] ring-2 ring-current"
                    />
                  )}
                  {/* A fine ring for each further Earth the place is on, in its color. */}
                  {!on &&
                    RINGS.slice(0, spot.earths.length - 1).map((inset, n) => (
                      <span
                        key={inset}
                        aria-hidden
                        className="absolute rounded-full border opacity-80"
                        style={{ inset, borderColor: earthColor(spot.earths[n + 1].earth) }}
                      />
                    ))}
                  <span
                    className={cn(
                      "relative flex items-center justify-center rounded-full",
                      on && "size-4 border border-current",
                      on && spot.fictional && "border-dashed",
                    )}
                  >
                    <span
                      style={{ color: earthColor(spot.earths[0].earth) }}
                      className={cn(
                        "rounded-full bg-current shadow-[0_0_6px_currentColor]",
                        on ? "size-2" : "size-1.5",
                        spot.fictional && !on && "opacity-60",
                      )}
                    />
                  </span>
                </span>
                <span
                  data-label
                  className={cn(
                    "absolute top-0 left-0 flex w-max flex-col gap-1 rounded-item border bg-background/80 px-2 py-0.5 text-left text-xs/4 tracking-wide shadow-[0_2px_8px_rgb(0_0_0/0.3)]",
                    on
                      ? "border-marquee/50 font-semibold text-foreground"
                      : "border-tint/15 font-medium text-foreground/85",
                  )}
                >
                  {name}
                  {level.art && (
                    // Its works, the MCU's Earth first, each framed in its
                    // Earth's color; shown only where they cover nothing.
                    <span data-art aria-hidden className="flex items-center gap-1 pb-1">
                      {spot.earths
                        .flatMap(({ earth, works }) => works.map((id) => ({ earth, id })))
                        .slice(0, ART)
                        .map(({ earth, id }) => (
                          <WorkThumb
                            key={`${earth}-${id}`}
                            work={WORK_BY_ID.get(id)!}
                            poster="h-12 w-8"
                            logo="h-7 w-13"
                            className="ring-current/70"
                            style={{ color: earthColor(earth) }}
                          />
                        ))}
                      {spot.works.length > ART && (
                        // Drawn, not written: the button is named for its
                        // place alone.
                        <span
                          data-more={`+${spot.works.length - ART}`}
                          className="numeric font-normal text-muted-foreground after:content-[attr(data-more)]"
                        />
                      )}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </TransformComponent>
      <ZoomFab
        // Against the whole world: New York close up is some 900 times it.
        zoom={gauge.endsWith("<") ? 0 : gauge.endsWith(">") ? 1 : 0.5}
        minZoom={0}
        maxZoom={1}
        readout={gauge.replace(/[<>]$/, "")}
        onZoomIn={() => zoomBy(1.8)}
        onZoomOut={() => zoomBy(1 / 1.8)}
        onFit={() => go(framingOf("map"), 300)}
      />
    </TransformWrapper>
  );
}
