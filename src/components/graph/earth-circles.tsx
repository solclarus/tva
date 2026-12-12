import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  TransformComponent,
  TransformWrapper,
  useTransformContext,
  useTransformEffect,
  type ReactZoomPanPinchRef,
} from "react-zoom-pan-pinch";

import type { Character } from "@/data/characters";
import { EARTH_META, type EarthId } from "@/data/works";
import {
  CANVAS,
  CIRCLES,
  crossingPath,
  earthThreads,
  labelAnchor,
  type Placed,
  SPACING,
  teamAngles,
  threadPath,
} from "@/lib/character-venn";
import { worksCount } from "@/lib/characters";
import { WORK_BY_ID } from "@/lib/graph/relations";
import { useI18n } from "@/lib/i18n";
import { motionMs } from "@/lib/motion";
import { cn } from "@/lib/utils";

import type { Room } from "./character-map";
import { attachDesktopInput, keepInView } from "./desktop-input";
import { EarthTag } from "./medium-badge";
import { Portrait } from "./portrait";
import { useTapAway } from "./use-tap-away";
import { ZoomFab } from "./zoom-fab";

const CIRCLE_BY_EARTH = new Map(CIRCLES.map((c) => [c.earth, c]));
const THREADS = earthThreads();

// Zoomed out no further than faces stay faces, as the works map stops
// where posters stay posters.
const MIN_ZOOM = 0.35;
const MAX_ZOOM = 2.5;
// Below this scale only the faces that stand out are named; the rest show
// their names when pointed at, or closer up.
const NAMES_FROM = 0.9;
// Close in, where every name shows, the faces shrink to this share of their
// size, leaving the names room between them; zoomed out they fill the grid.
const NAMED_FACE = 0.65;
// An Earth with this few people names them all at any scale.
const FEW = 6;
// Faces in pixels: a lead, a major figure, and Stan Lee; anyone else by
// how many works they're in, between the two quiet sizes.
const FACE = { lead: 80, major: 68, real: 92, quiet: [44, 64] as const };
// Zoomed out only the faces that stand out show; zooming in brings in the
// rest, those in more works first: from each scale, anyone in at least this
// many works. The others wait as a faint dot.
const SHOWN_FROM: [zoom: number, works: number][] = [
  [NAMES_FROM, 0],
  [0.7, 3],
  [0.5, 5],
];
const DOT = 12;
// What a scale shows: whether every name, and who's a face rather than a dot.
const levelOf = (zoom: number) => ({
  named: zoom >= NAMES_FROM,
  minWorks: SHOWN_FROM.find(([from]) => zoom >= from)?.[1] ?? Infinity,
});
// The labels' sizes at a scale, set straight on the page as it zooms.
function setScales(el: HTMLElement, zoom: number) {
  // Zoomed out, an Earth's name alone shows, and with each lead's name it
  // keeps a readable size rather than shrinking with the diagram.
  const grow = (most: number) => String(Math.min(most, Math.max(1, 1 / zoom)));
  el.style.setProperty("--label-scale", zoom < 0.75 ? grow(1.6) : "1");
  el.style.setProperty("--lead-scale", grow(1.5));
  el.style.setProperty("--pin-scale", grow(2.4));
  el.style.setProperty("--hub-scale", grow(1.25));
}
const faceOf = (works: number) =>
  Math.round(Math.min(FACE.quiet[1], FACE.quiet[0] + (works - 1) * 3));

export function EarthCircles({
  room,
  placed,
  standing,
  counts,
  currentId,
  pickedEarth,
  onPick,
  onPickEarth,
  onTapAway,
  fitKey,
}: {
  room: Room;
  placed: Placed[];
  standing: Map<string, "lead" | "major">;
  counts: Map<string, number>;
  currentId: string | null;
  pickedEarth: EarthId | null;
  onPick: (id: string) => void;
  // A tap inside an Earth's circle, between its faces: focuses it.
  onPickEarth: (earth: EarthId) => void;
  // A tap on the ground, between the Earths: lets go of what's picked.
  onTapAway: () => void;
  // Changes when the room does, to fit again.
  fitKey: string;
}) {
  const { t, earthLabel, titleOf } = useI18n();
  const crossings = useMemo(
    () =>
      placed
        .filter((p) => p.character.id === currentId)
        .flatMap((p) =>
          p.crossings.map((crossing) => ({
            crossing,
            ...crossingPath(p, CIRCLE_BY_EARTH.get(crossing.to)!),
          })),
        ),
    [placed, currentId],
  );
  const teams = useMemo(() => teamAngles(placed), [placed]);

  const width = window.innerWidth - room.left - room.right;
  const height = window.innerHeight - room.top - room.bottom;
  const scale = Math.max(MIN_ZOOM, Math.min(width / CANVAS.width, height / CANVAS.height, 1));
  const x = room.left + (width - CANVAS.width * scale) / 2;
  const y = room.top + (height - CANVAS.height * scale) / 2;
  // It opens on the MCU's Earth with the nearest others round it, so a
  // first look sees its faces at a size to read, its neighbours at the
  // edges; fitting shows the whole.
  const home = CIRCLE_BY_EARTH.get("616")!;
  const openScale = Math.min(0.85, Math.max(scale, Math.min(width, height) / (home.r * 1.7)));
  const openX = room.left + width / 2 - home.x * openScale;
  const openY = room.top + height / 2 - home.y * openScale;
  // A zoom redraws nothing until it crosses into another level (more names,
  // more faces): the labels' sizes are set straight on the page, and the
  // scale shown by the zoom buttons alone. Redrawing on every step would
  // have the zoom measure the page again each time. A refit starts again
  // from its own opening scale.
  const scales = useRef<HTMLDivElement>(null);
  const [level, setLevel] = useState(() => ({ fitKey, ...levelOf(openScale) }));
  const { named, minWorks } = level.fitKey === fitKey ? level : levelOf(openScale);
  const onScale = (zoom: number) => {
    if (scales.current) setScales(scales.current, zoom);
    const next = levelOf(zoom);
    setLevel((prev) =>
      prev.fitKey === fitKey && prev.named === next.named && prev.minWorks === next.minWorks
        ? prev
        : { fitKey, ...next },
    );
  };
  useLayoutEffect(() => {
    if (scales.current) setScales(scales.current, openScale);
  }, [fitKey, openScale]);

  // An Earth picked in the list comes to the middle, as large as it fits.
  const transform = useRef<ReactZoomPanPinchRef>(null);
  // A tap on the canvas: inside a circle focuses its Earth, between them
  // lets go. The canvas is scaled, so the point is measured against it.
  const tapAway = useTapAway((event) => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.left) * CANVAS.width) / box.width;
    const y = ((event.clientY - box.top) * CANVAS.height) / box.height;
    const hit = CIRCLES.find((c) => Math.hypot(x - c.x, y - c.y) <= c.r);
    if (hit) onPickEarth(hit.earth);
    else onTapAway();
  });
  const framing = (earth: EarthId | null) => {
    const c = earth && CIRCLE_BY_EARTH.get(earth);
    if (!c) return null;
    const s = Math.min(1.4, Math.min(width, height) / (c.r * 2.4));
    return { x: room.left + width / 2 - c.x * s, y: room.top + height / 2 - c.y * s, s };
  };
  // Picking one with the card already open moves there; opening the card
  // refits the view, which then starts there (below).
  const framed = framing(pickedEarth);
  useEffect(() => {
    if (framed) transform.current?.setTransform(framed.x, framed.y, framed.s, motionMs(400));
    // Only a new Earth moves the view; the room changing refits it anyway.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pickedEarth]);

  // Someone picked who crossed comes to the middle with the Earths they went
  // to, so where they went is in sight, clear of the lists.
  useEffect(() => {
    const ref = transform.current;
    if (!ref || crossings.length === 0) return;
    const from = placed.find((p) => p.character.id === currentId)!;
    const xs = [from.x, ...crossings.map((c) => c.end.x)];
    const ys = [from.y, ...crossings.map((c) => c.end.y)];
    const s = Math.max(ref.instance.state.scale, 0.6);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
    const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    ref.setTransform(
      room.left + width / 2 - cx * s,
      room.top + height / 2 - cy * s,
      s,
      motionMs(400),
    );
  }, [crossings, currentId, placed, room.left, room.top, width, height]);

  return (
    <div
      ref={scales}
      className="contents"
      style={{ "--face-scale": named ? NAMED_FACE : 1 } as React.CSSProperties}
    >
      <TransformWrapper
        key={fitKey}
        ref={transform}
        initialScale={framed?.s ?? openScale}
        initialPositionX={framed?.x ?? openX}
        initialPositionY={framed?.y ?? openY}
        minScale={MIN_ZOOM}
        maxScale={MAX_ZOOM}
        onTransform={(_ref, state) => onScale(state.scale)}
        limitToBounds={false}
        doubleClick={{ step: 0.6, mode: "zoomIn" }}
        // Desktop wheel and trackpad input is handled by attachDesktopInput,
        // as on the works map.
        wheel={{ disabled: true }}
        pinch={{ step: 5 }}
        onPanningStop={(ref) => {
          const { positionX, positionY, scale: s } = ref.instance.state;
          const next = keepInView(ref, { x: positionX, y: positionY, scale: s });
          if (next.x !== positionX || next.y !== positionY) {
            ref.setTransform(next.x, next.y, s, motionMs(200));
          }
        }}
        onInit={(ref) => {
          attachDesktopInput(ref, { minScale: MIN_ZOOM, maxScale: MAX_ZOOM });
          // It may start framed on an Earth rather than at the opening scale.
          onScale(ref.instance.state.scale);
        }}
      >
        {(utils) => (
          <>
            <TransformComponent
              wrapperStyle={{ width: "100vw", height: "100dvh" }}
              contentStyle={{ width: CANVAS.width, height: CANVAS.height }}
            >
              <div
                {...tapAway}
                className="relative"
                style={{ width: CANVAS.width, height: CANVAS.height }}
              >
                {CIRCLES.map((c) => {
                  const box = { left: c.x - c.r, top: c.y - c.r, width: c.r * 2, height: c.r * 2 };
                  const on = pickedEarth === c.earth;
                  return (
                    <div
                      key={c.earth}
                      aria-hidden
                      className={cn("transition-opacity", pickedEarth && !on && "opacity-35")}
                    >
                      {/* A glow at the rim in the Earth's color, clear in
                          the middle, behind a fine edge. */}
                      <div
                        className={cn(
                          "absolute rounded-full",
                          on ? "opacity-45" : "opacity-25",
                          EARTH_META[c.earth].colorClass,
                        )}
                        style={{
                          ...box,
                          maskImage: "radial-gradient(circle, transparent 62%, black 100%)",
                        }}
                      />
                      <div
                        className={cn(
                          "absolute rounded-full border",
                          on ? "opacity-100" : "opacity-70",
                          // The TVA isn't an Earth: drawn dashed.
                          c.earth === "tva" && "border-dashed",
                          EARTH_META[c.earth].cardClass,
                        )}
                        style={box}
                      />
                    </div>
                  );
                })}
                <svg
                  aria-hidden
                  className="pointer-events-none absolute inset-0 overflow-visible text-marquee"
                  width={CANVAS.width}
                  height={CANVAS.height}
                >
                  <defs>
                    <marker
                      id="crossing-head"
                      viewBox="0 0 10 10"
                      refX="8"
                      refY="5"
                      markerWidth="7"
                      markerHeight="7"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 0 L 10 5 L 0 10 z" fill="currentColor" />
                    </marker>
                  </defs>
                  {/* The threads between Earths, always there, each a
                      bridge grown from both rims. */}
                  {THREADS.map((thread, i) => {
                    const key = `${thread.a}|${thread.b}`;
                    const lit =
                      pickedEarth !== null &&
                      (thread.a === pickedEarth || thread.b === pickedEarth);
                    const faded = (pickedEarth !== null && !lit) || crossings.length > 0;
                    // Not all at once: each starts a little after the last.
                    const delay = `${(i * 0.37) % 2.4}s`;
                    const { bridge, d, back } = threadPath(
                      CIRCLE_BY_EARTH.get(thread.a)!,
                      CIRCLE_BY_EARTH.get(thread.b)!,
                    );
                    return (
                      <g key={key}>
                        {/* The line itself beats, unless something else is
                            looked at. */}
                        <path
                          d={bridge}
                          fill="currentColor"
                          className={cn(
                            "transition-opacity",
                            faded ? "opacity-10" : lit ? "opacity-90" : "thread-beat",
                          )}
                          style={faded ? undefined : { animationDelay: delay }}
                        />
                        {/* With each beat a surge runs from where most left. */}
                        {!faded && (
                          <path
                            d={thread.toward === thread.b ? d : back}
                            pathLength={100}
                            fill="none"
                            stroke="currentColor"
                            strokeLinecap="round"
                            strokeWidth={7}
                            className="thread-surge blur-[2px]"
                            style={{ animationDelay: delay }}
                          />
                        )}
                      </g>
                    );
                  })}
                  {/* The MCU's teams, named along the inside of its rim:
                      upright whichever side they're on. */}
                  {teams.map(({ team, angle }) => {
                    const r = home.r - (Math.sin(angle) > 0 ? 8 : 24);
                    const half = 0.45;
                    const below = Math.sin(angle) > 0;
                    const [a0, a1] = below
                      ? [angle + half, angle - half]
                      : [angle - half, angle + half];
                    const at = (a: number) =>
                      `${home.x + Math.cos(a) * r} ${home.y + Math.sin(a) * r}`;
                    return (
                      <g key={team} className="opacity-85">
                        <path
                          id={`team-${team}`}
                          d={`M ${at(a0)} A ${r} ${r} 0 0 ${below ? 0 : 1} ${at(a1)}`}
                          fill="none"
                        />
                        <text
                          className="fill-current font-mono text-base font-medium tracking-[0.25em]"
                          textAnchor="middle"
                        >
                          <textPath href={`#team-${team}`} startOffset="50%">
                            {t.teamShort[team]}
                          </textPath>
                        </text>
                      </g>
                    );
                  })}
                  {crossings.map(({ crossing, d }) => (
                    <path
                      key={crossing.to}
                      d={d}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={3}
                      markerEnd="url(#crossing-head)"
                    />
                  ))}
                </svg>
                {/* Where they went, by the Earth the arrow reaches (so two
                    from one face don't stack), kept readable however far out. */}
                {crossings.map(({ crossing, end }) => (
                  <div
                    key={crossing.to}
                    className="absolute z-30 -translate-1/2 rounded-full bg-marquee px-3 py-1 text-xs font-medium whitespace-nowrap text-background shadow-lg shadow-black/50"
                    style={{ left: end.x, top: end.y, scale: "var(--pin-scale)" }}
                  >
                    {t.crossedTo(earthLabel(crossing.to), titleOf(WORK_BY_ID.get(crossing.work)!))}
                  </div>
                ))}
                {CIRCLES.map((c) => {
                  const count = counts.get(c.earth) ?? 0;
                  // An Earth of several has its name in its middle, which
                  // its people leave free; one alone, or none, outside.
                  const inside = count > 1;
                  const at = inside ? c : labelAnchor(c);
                  return (
                    <div
                      key={c.earth}
                      className={cn(
                        "absolute z-10 flex -translate-1/2 flex-col items-center text-center transition-opacity [text-shadow:0_0_6px_var(--canvas),0_0_12px_var(--canvas)]",
                        pickedEarth && pickedEarth !== c.earth && "opacity-35",
                      )}
                      style={{
                        left: at.x,
                        top: at.y,
                        // In the middle it can't grow past its people.
                        scale: inside ? "var(--hub-scale)" : "var(--label-scale)",
                      }}
                    >
                      <span
                        className={cn(
                          "flex items-center gap-2 font-semibold whitespace-nowrap",
                          inside ? "text-base" : "text-xs",
                        )}
                      >
                        <EarthTag
                          earth={c.earth}
                          className={cn(
                            "bg-background/60 backdrop-blur-sm",
                            inside ? "text-xs" : "text-xs",
                          )}
                        />
                      </span>
                    </div>
                  );
                })}
                {placed.map((p) => (
                  <Icon
                    key={p.character.id}
                    character={p.character}
                    x={p.x}
                    y={p.y}
                    standing={standing.get(p.character.id)}
                    named={named || (counts.get(p.character.earth) ?? 0) <= FEW}
                    // An Earth of few shows them all at any scale.
                    minWorks={(counts.get(p.character.earth) ?? 0) <= FEW ? 0 : minWorks}
                    current={p.character.id === currentId}
                    dim={!!pickedEarth && p.character.earth !== pickedEarth}
                    onPick={onPick}
                  />
                ))}
              </div>
            </TransformComponent>
            <LiveZoomFab
              minZoom={MIN_ZOOM}
              maxZoom={MAX_ZOOM}
              onZoomIn={() => utils.zoomIn(0.25, motionMs(200))}
              onZoomOut={() => utils.zoomOut(0.25, motionMs(200))}
              onFit={() => utils.setTransform(x, y, scale, motionMs(200))}
            />
          </>
        )}
      </TransformWrapper>
    </div>
  );
}

// The zoom buttons, showing the scale in whole percent: they alone redraw
// as it changes.
function LiveZoomFab(props: Omit<React.ComponentProps<typeof ZoomFab>, "zoom">) {
  const context = useTransformContext();
  const [zoom, setZoom] = useState(() => Math.round(context.state.scale * 100) / 100);
  useTransformEffect(
    useCallback(({ state }: { state: { scale: number } }) => {
      setZoom(Math.round(state.scale * 100) / 100);
    }, []),
  );
  return <ZoomFab zoom={zoom} {...props} />;
}

// The name a character goes by, short enough for an icon: the last of the
// names joined with a slash ("Iron Man" for "Tony Stark / Iron Man").
export function shortName(name: string) {
  return name.split(/\s*[/／]\s*/).at(-1)!;
}

function Icon({
  character,
  x,
  y,
  standing,
  named,
  minWorks,
  current,
  dim,
  onPick,
}: {
  character: Character;
  x: number;
  y: number;
  // An Earth's lead is largest and keeps its name readable at any scale;
  // a major figure is larger; anyone else is quiet.
  standing: "lead" | "major" | undefined;
  // Named at this scale; otherwise only when pointed at or focused.
  named: boolean;
  // Anyone quiet in fewer works than this is a dot at this scale.
  minWorks: number;
  current: boolean;
  // Another Earth is picked in the list.
  dim: boolean;
  // In none of the works watched yet.
  onPick: (id: string) => void;
}) {
  const { t, locale, earthLabel } = useI18n();
  const name = locale === "ja" ? character.nameJa : character.name;
  const real = character.earth === "1218";
  const lead = standing === "lead" || real;
  const major = standing === "major";
  const works = worksCount(character.id);
  const dot = !lead && !major && !current && works < minWorks;
  const face = dot ? DOT : real ? FACE.real : lead ? FACE.lead : major ? FACE.major : faceOf(works);
  // A major figure's name joins the lead's only closer in, where they no
  // longer crowd it.
  const shown = lead || named || current;
  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        onPick(character.id);
      }}
      aria-pressed={current}
      // A dot is passed over until zoomed in on.
      aria-hidden={dot || undefined}
      tabIndex={dot ? -1 : undefined}
      title={name}
      className={cn(
        "group absolute flex flex-col items-center gap-1 rounded-item transition-opacity focus-visible:outline-none motion-reduce:transition-none",
        dim && !current && "opacity-30",
        dot && "pointer-events-none",
        lead || current ? "z-3" : major ? "z-2" : "z-1 hover:z-4 focus-visible:z-4",
      )}
      style={{
        left: x - SPACING / 2,
        top: `calc(${y}px - ${face / 2}px * var(--face-scale))`,
        width: SPACING,
      }}
    >
      <span aria-hidden className="relative">
        {current && (
          <span className="select-ping pointer-events-none absolute -inset-1 rounded-full text-marquee shadow-[0_0_14px_currentColor] ring-2 ring-marquee" />
        )}
        <Portrait
          character={character}
          className={cn(
            "shadow-sm transition-[scale,opacity,filter] group-hover:scale-110 motion-reduce:transition-none group-focus-visible:ring-2 group-focus-visible:ring-marquee",
            lead && !real && "shadow-md shadow-black/40",
            major && "shadow-md shadow-black/30",
            // A dot waits faint; everyone else a fine edge, in full color like the rest.
            dot && "opacity-40",
            !lead && !major && !current && !dot && "border",
            real &&
              "border-marquee shadow-lg shadow-marquee/30 ring-2 ring-marquee/40 ring-offset-2 ring-offset-canvas",
            current && "ring-3 ring-marquee",
          )}
          style={{
            width: `calc(${face}px * var(--face-scale))`,
            height: `calc(${face}px * var(--face-scale))`,
          }}
        />
      </span>
      <span
        className={cn(
          "text-center [word-break:auto-phrase] transition-opacity",
          lead
            ? // Grows as the diagram zooms out, from its top, so it stays readable.
              "origin-top rounded-full bg-background/70 px-2 text-xs/tight font-medium whitespace-nowrap backdrop-blur"
            : "line-clamp-2 w-full",
          major && "text-xs/tight font-medium",
          !lead && !major && "text-xs/tight",
          dot && "hidden",
          !shown && "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100",
        )}
        style={lead ? { scale: "var(--lead-scale)" } : undefined}
      >
        {/* Read out in full; shown by the name they go by. */}
        <span aria-hidden className={cn(real && "font-semibold")}>
          {shortName(name)}
        </span>
        <span className="sr-only">{`${name}, ${earthLabel(character.earth)}`}</span>
      </span>
      {real && (
        <span aria-hidden className="text-xs font-semibold text-marquee italic">
          {t.excelsior}
        </span>
      )}
    </button>
  );
}
