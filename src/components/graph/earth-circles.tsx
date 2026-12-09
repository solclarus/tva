import { useEffect, useMemo, useRef, useState } from "react";
import {
  TransformComponent,
  TransformWrapper,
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
// An Earth with this few people names them all at any scale.
const FEW = 6;
// Faces in pixels: a lead, a major figure, and Stan Lee; anyone else by
// how many works they're in, between the two quiet sizes.
const FACE = { lead: 70, major: 60, real: 80, quiet: [38, 55] as const };
const faceOf = (works: number) =>
  Math.round(Math.min(FACE.quiet[1], FACE.quiet[0] + (works - 1) * 2.5));

export function EarthCircles({
  room,
  placed,
  standing,
  counts,
  met,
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
  // Everyone met in the works watched; null before anything is watched.
  met: Set<string> | null;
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
  const metBy = useMemo(() => {
    const by = new Map<string, number>();
    if (met)
      for (const p of placed) {
        if (met.has(p.character.id))
          by.set(p.character.earth, (by.get(p.character.earth) ?? 0) + 1);
      }
    return by;
  }, [placed, met]);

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
  // The scale shown, in whole percent: set only when that changes, so a
  // zoom doesn't redraw every icon on every frame. A refit starts again
  // from its own opening scale.
  const [zoomed, setZoomed] = useState({ fitKey, zoom: openScale });
  const zoom = zoomed.fitKey === fitKey ? zoomed.zoom : openScale;
  const named = zoom >= NAMES_FROM;
  // Zoomed out, an Earth's name alone shows, and with each lead's name it
  // keeps a readable size rather than shrinking with the diagram.
  const far = zoom < 0.75;
  const grow = (most: number) => Math.min(most, Math.max(1, 1 / zoom));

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
      className="contents"
      style={
        {
          "--label-scale": far ? grow(1.6) : 1,
          "--lead-scale": grow(1.5),
          "--pin-scale": grow(2.4),
          "--hub-scale": grow(1.25),
        } as React.CSSProperties
      }
    >
      <TransformWrapper
        key={fitKey}
        ref={transform}
        initialScale={framed?.s ?? openScale}
        initialPositionX={framed?.x ?? openX}
        initialPositionY={framed?.y ?? openY}
        minScale={MIN_ZOOM}
        maxScale={MAX_ZOOM}
        onTransform={(_ref, state) =>
          setZoomed({ fitKey, zoom: Math.round(state.scale * 100) / 100 })
        }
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
          setZoomed({ fitKey, zoom: Math.round(ref.instance.state.scale * 100) / 100 });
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
                          className="fill-current font-mono text-[17px] font-medium tracking-[0.25em]"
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
                    className="absolute z-30 -translate-1/2 rounded-full bg-marquee px-2.5 py-1 text-xs font-medium whitespace-nowrap text-background shadow-lg shadow-black/50"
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
                          "flex items-center gap-1.5 font-semibold whitespace-nowrap",
                          inside ? "text-base" : "text-sm",
                        )}
                      >
                        <span
                          className={`size-2.5 rounded-full ${EARTH_META[c.earth].colorClass}`}
                        />
                        {earthLabel(c.earth)}
                        {count > 0 && (
                          <span className="font-mono text-xs font-normal text-muted-foreground tabular-nums">
                            {met ? (
                              <>
                                <span aria-hidden>{`${metBy.get(c.earth) ?? 0}/${count}`}</span>
                                <span className="sr-only">
                                  {t.metOf(metBy.get(c.earth) ?? 0, count)}
                                </span>
                              </>
                            ) : (
                              count
                            )}
                          </span>
                        )}
                      </span>
                      {/* Far out, the line about the Earth is only read out. */}
                      <span
                        className={cn(
                          "text-xs text-muted-foreground",
                          inside ? "max-w-32 text-balance" : "whitespace-nowrap",
                          far && "sr-only",
                        )}
                      >
                        {t.earthHome[c.earth]}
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
                    current={p.character.id === currentId}
                    dim={!!pickedEarth && p.character.earth !== pickedEarth}
                    unmet={!!met && !met.has(p.character.id)}
                    onPick={onPick}
                  />
                ))}
              </div>
            </TransformComponent>
            <ZoomFab
              zoom={zoom}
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
  current,
  dim,
  unmet,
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
  current: boolean;
  // Another Earth is picked in the list.
  dim: boolean;
  // In none of the works watched yet.
  unmet: boolean;
  onPick: (id: string) => void;
}) {
  const { t, locale, earthLabel } = useI18n();
  const name = locale === "ja" ? character.nameJa : character.name;
  const real = character.earth === "1218";
  const lead = standing === "lead" || real;
  const major = standing === "major";
  const face = real
    ? FACE.real
    : lead
      ? FACE.lead
      : major
        ? FACE.major
        : faceOf(worksCount(character.id));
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
      title={name}
      className={cn(
        "group absolute flex flex-col items-center gap-1 rounded-item transition-opacity focus-visible:outline-none",
        dim && !current && "opacity-30",
        lead || current ? "z-3" : major ? "z-2" : "z-1 hover:z-4 focus-visible:z-4",
      )}
      style={{
        left: x - SPACING / 2,
        top: y - face / 2,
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
            "shadow-sm transition-[scale,opacity,filter] group-hover:scale-110 group-focus-visible:ring-2 group-focus-visible:ring-marquee",
            lead && !real && "shadow-md shadow-black/40",
            major && "shadow-md shadow-black/30",
            // Everyone else stays quiet, a fine edge and muted, until looked at.
            !lead &&
              !major &&
              !current &&
              "border opacity-75 saturate-[0.6] group-hover:opacity-100 group-hover:saturate-100 group-focus-visible:saturate-100",
            // Not met yet: a shadow of a face until watched.
            unmet &&
              !current &&
              "opacity-30 grayscale group-hover:opacity-100 group-hover:grayscale-0 group-focus-visible:opacity-100 group-focus-visible:grayscale-0",
            real &&
              "border-marquee shadow-lg shadow-marquee/30 ring-2 ring-marquee/40 ring-offset-2 ring-offset-canvas",
            current && "ring-3 ring-marquee",
          )}
          style={{ width: face, height: face }}
        />
      </span>
      <span
        className={cn(
          "text-center [word-break:auto-phrase] transition-opacity",
          lead
            ? // Grows as the diagram zooms out, from its top, so it stays readable.
              "origin-top rounded-full bg-background/70 px-1.5 text-xs/tight font-medium whitespace-nowrap backdrop-blur"
            : "line-clamp-2 w-full",
          major && "text-xs/tight font-medium",
          !lead && !major && "text-[0.6875rem]/tight",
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
        <span aria-hidden className="text-[0.625rem] font-semibold text-marquee italic">
          {t.excelsior}
        </span>
      )}
    </button>
  );
}
