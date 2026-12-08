import { useEffect, useMemo, useRef, useState } from "react";
import {
  TransformComponent,
  TransformWrapper,
  type ReactZoomPanPinchRef,
} from "react-zoom-pan-pinch";

import { CHARACTER_BY_ID, type Character } from "@/data/characters";
import { EARTH_META, type EarthId } from "@/data/works";
import { layOutTimeline } from "@/lib/earth-timeline";
import { useI18n } from "@/lib/i18n";
import { motionMs } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { useWatched } from "@/lib/watched";

import type { Room } from "./character-map";
import { attachDesktopInput, keepInView } from "./desktop-input";
import { Portrait } from "./portrait";
import { ZoomFab } from "./zoom-fab";

const MIN_ZOOM = 0.3;
const MAX_ZOOM = 2;
const TIMELINE = layOutTimeline();
const LANE_BY_EARTH = new Map(TIMELINE.lanes.map((l) => [l.earth, l]));
const TODAY = TIMELINE.xOf(new Date().toISOString().slice(0, 10));

// A link's line between two lanes at one work: out to the right and back,
// so links at the same moment stay apart from the dots on the lanes.
function linkPath(x: number, from: number, to: number) {
  const bow = 28 + Math.abs(to - from) * 0.08;
  return `M ${x} ${from} C ${x + bow} ${from}, ${x + bow} ${to}, ${x} ${to}`;
}

export function EarthTimeline({
  room,
  leads,
  currentId,
  pickedEarth,
  onPick,
  onSelectWork,
  fitKey,
}: {
  room: Room;
  // Each Earth's lead, who heads its lane.
  leads: Map<EarthId, Character>;
  currentId: string | null;
  pickedEarth: EarthId | null;
  onPick: (id: string) => void;
  onSelectWork: (id: string) => void;
  fitKey: string;
}) {
  const { t, earthLabel, titleOf, locale } = useI18n();
  const nameOf = (c: Character) => (locale === "ja" ? c.nameJa : c.name);
  const watched = useWatched();
  const { canvas, lanes, links, years } = TIMELINE;
  // The current character's works are lit, the rest of the dots quiet.
  const theirs = useMemo(() => {
    if (!currentId) return null;
    return new Set(links.filter((l) => l.people.includes(currentId)).map((l) => l.work.id));
  }, [currentId, links]);

  const width = window.innerWidth - room.left - room.right;
  const height = window.innerHeight - room.top - room.bottom;
  // Fitting shows every lane from top to bottom; it opens with today at the
  // right, since most of the crossing is recent.
  const scale = Math.max(MIN_ZOOM, Math.min(1, height / canvas.height, width / canvas.width));
  // Readable from the first look: the trunk and the lanes nearest it, the
  // rest a drag down.
  const openScale = Math.max(0.6, Math.min(0.9, height / canvas.height));
  const openX = room.left + width - (TODAY + 160) * openScale;
  const openY = room.top + Math.max(0, (height - canvas.height * openScale) / 2);
  const [zoomed, setZoomed] = useState({ fitKey, zoom: openScale });
  const zoom = zoomed.fitKey === fitKey ? zoomed.zoom : openScale;

  // An Earth picked in the list: its lane comes to the middle, across.
  const transform = useRef<ReactZoomPanPinchRef>(null);
  useEffect(() => {
    const lane = pickedEarth && LANE_BY_EARTH.get(pickedEarth);
    const ref = transform.current;
    if (!lane || !ref) return;
    const { positionX, scale: s } = ref.instance.state;
    ref.setTransform(positionX, room.top + height / 2 - lane.y * s, s, motionMs(400));
  }, [pickedEarth, room.top, height]);

  return (
    <TransformWrapper
      key={fitKey}
      ref={transform}
      initialScale={openScale}
      initialPositionX={openX}
      initialPositionY={openY}
      minScale={MIN_ZOOM}
      maxScale={MAX_ZOOM}
      onTransform={(_ref, state) =>
        setZoomed({ fitKey, zoom: Math.round(state.scale * 100) / 100 })
      }
      limitToBounds={false}
      doubleClick={{ step: 0.6, mode: "zoomIn" }}
      wheel={{ disabled: true }}
      pinch={{ step: 5 }}
      onPanningStop={(ref) => {
        const { positionX, positionY, scale: s } = ref.instance.state;
        const next = keepInView(ref, { x: positionX, y: positionY, scale: s });
        if (next.x !== positionX || next.y !== positionY) {
          ref.setTransform(next.x, next.y, s, motionMs(200));
        }
      }}
      onInit={(ref) => attachDesktopInput(ref, { minScale: MIN_ZOOM, maxScale: MAX_ZOOM })}
    >
      {(utils) => (
        <>
          <TransformComponent
            wrapperStyle={{ width: "100vw", height: "100dvh" }}
            contentStyle={{ width: canvas.width, height: canvas.height }}
          >
            <div className="relative" style={{ width: canvas.width, height: canvas.height }}>
              {years.map(({ year, x }) => (
                <div key={year} aria-hidden className="absolute inset-y-0" style={{ left: x }}>
                  <div className="absolute inset-y-0 w-px bg-tint/8" />
                  <span className="absolute top-6 left-1.5 font-mono text-xs text-muted-foreground tabular-nums">
                    {year}
                  </span>
                </div>
              ))}
              <div
                aria-hidden
                className="absolute top-10 bottom-0 w-px border-l border-dashed border-marquee/60"
                style={{ left: TODAY }}
              />
              {lanes.map((lane) => {
                const lead = leads.get(lane.earth);
                const about = t.earthHome[lane.earth];
                const dim = pickedEarth !== null && pickedEarth !== lane.earth;
                return (
                  <section
                    key={lane.earth}
                    aria-label={earthLabel(lane.earth)}
                    className={cn("transition-opacity", dim && "opacity-30")}
                  >
                    {/* The lane's line, in its Earth's color: the MCU's,
                        the trunk, heavier. */}
                    <div
                      aria-hidden
                      className={cn(
                        "absolute -translate-y-1/2 rounded-full opacity-60",
                        lane.earth === "616" ? "h-1" : "h-0.5",
                        EARTH_META[lane.earth].colorClass,
                      )}
                      style={{ left: lane.from - 12, width: lane.to - lane.from + 24, top: lane.y }}
                    />
                    {/* Its name and lead, before its first moment. */}
                    <div
                      className="absolute flex -translate-x-full -translate-y-1/2 items-center gap-2 pr-5 [text-shadow:0_0_6px_var(--canvas)]"
                      style={{ left: lane.from - 12, top: lane.y }}
                    >
                      <span className="flex max-w-52 flex-col items-end text-right">
                        <span className="truncate text-xs font-medium">
                          {about ?? earthLabel(lane.earth)}
                        </span>
                        {about && (
                          <span className="flex items-center gap-1 font-mono text-[0.6875rem] text-muted-foreground">
                            <span
                              aria-hidden
                              className={cn(
                                "size-1.5 rounded-full",
                                EARTH_META[lane.earth].colorClass,
                              )}
                            />
                            {earthLabel(lane.earth)}
                          </span>
                        )}
                      </span>
                      {lead && (
                        <button
                          type="button"
                          onClick={() => onPick(lead.id)}
                          aria-pressed={lead.id === currentId}
                          title={nameOf(lead)}
                          aria-label={nameOf(lead)}
                          className="rounded-full focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none"
                        >
                          <Portrait
                            character={lead}
                            className={cn(
                              "size-10 transition-transform hover:scale-110",
                              lead.id === currentId && "ring-3 ring-marquee",
                            )}
                          />
                        </button>
                      )}
                    </div>
                    <ol aria-label={t.worksHere(earthLabel(lane.earth))}>
                      {lane.dots.map(({ work, x }) => {
                        const seen = watched.has(work.id);
                        return (
                          <li key={work.id}>
                            <button
                              type="button"
                              onClick={() => onSelectWork(work.id)}
                              title={titleOf(work)}
                              aria-label={titleOf(work)}
                              className={cn(
                                "absolute size-3 -translate-1/2 rounded-full border-2 transition-[scale,opacity] hover:scale-150 focus-visible:scale-150 focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none",
                                EARTH_META[lane.earth].cardClass,
                                // Watched, filled; not yet, an open ring.
                                seen ? EARTH_META[lane.earth].colorClass : "bg-canvas",
                                theirs && !theirs.has(work.id) && "opacity-40",
                              )}
                              style={{ left: x, top: lane.y }}
                            />
                          </li>
                        );
                      })}
                    </ol>
                  </section>
                );
              })}
              <svg
                aria-hidden
                className="pointer-events-none absolute inset-0 overflow-visible text-marquee"
                width={canvas.width}
                height={canvas.height}
              >
                {links.map((link, i) => {
                  const from = LANE_BY_EARTH.get(link.from)!.y;
                  const to = LANE_BY_EARTH.get(link.to)!.y;
                  const lit =
                    (theirs?.has(link.work.id) ?? true) &&
                    (pickedEarth === null || pickedEarth === link.from || pickedEarth === link.to);
                  const d = linkPath(link.x, from, to);
                  return (
                    <g key={`${link.work.id}|${link.from}|${link.to}`}>
                      {/* Where people crossed, a pulse runs down it. */}
                      {lit && link.people.length > 0 && (
                        <path
                          d={d}
                          pathLength={100}
                          fill="none"
                          stroke="currentColor"
                          strokeLinecap="round"
                          strokeWidth={5}
                          className="thread-pulse drop-shadow-[0_0_6px_var(--marquee)]"
                          style={{ animationDelay: `${(i * 0.37) % 2.8}s` }}
                        />
                      )}
                      <path
                        d={d}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={link.people.length > 0 ? 2 : 1.5}
                        strokeDasharray={link.people.length > 0 ? undefined : "4 4"}
                        className={cn("transition-opacity", lit ? "opacity-70" : "opacity-15")}
                      />
                    </g>
                  );
                })}
              </svg>
              {/* Who crossed, as faces at the bend of each link. */}
              {links
                .filter((link) => link.people.length > 0)
                .map((link) => {
                  const from = LANE_BY_EARTH.get(link.from)!.y;
                  const to = LANE_BY_EARTH.get(link.to)!.y;
                  const bend = 28 + Math.abs(to - from) * 0.08;
                  const title = titleOf(link.work);
                  return (
                    <ul
                      key={`${link.work.id}|${link.from}|${link.to}`}
                      aria-label={t.crossedIn(title, link.people.length)}
                      title={t.crossedIn(title, link.people.length)}
                      className="absolute z-10 flex -translate-y-1/2 -space-x-1.5"
                      style={{ left: link.x + bend * 0.75 + 4, top: (from + to) / 2 }}
                    >
                      {link.people.map((id) => {
                        const character = CHARACTER_BY_ID.get(id)!;
                        return (
                          <li key={id} className="relative focus-within:z-10 hover:z-10">
                            <button
                              type="button"
                              onClick={() => onPick(id)}
                              aria-pressed={id === currentId}
                              aria-label={nameOf(character)}
                              title={nameOf(character)}
                              className="block rounded-full focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none"
                            >
                              <Portrait
                                character={character}
                                className={cn(
                                  "size-6 border-2 border-card transition-transform hover:scale-125",
                                  id === currentId && "ring-2 ring-marquee",
                                )}
                              />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  );
                })}
            </div>
          </TransformComponent>
          <ZoomFab
            zoom={zoom}
            minZoom={MIN_ZOOM}
            maxZoom={MAX_ZOOM}
            onZoomIn={() => utils.zoomIn(0.25, motionMs(200))}
            onZoomOut={() => utils.zoomOut(0.25, motionMs(200))}
            onFit={() =>
              utils.setTransform(
                room.left + Math.max(0, (width - canvas.width * scale) / 2),
                room.top + Math.max(0, (height - canvas.height * scale) / 2),
                scale,
                motionMs(200),
              )
            }
          />
        </>
      )}
    </TransformWrapper>
  );
}
