import { Globe2, Users } from "lucide-react";
import { useMemo, useState } from "react";
import { TransformComponent, TransformWrapper } from "react-zoom-pan-pinch";

import { APPEARANCES } from "@/data/appearances";
import { CHARACTERS, type Character } from "@/data/characters";
import { EARTH_META, type EarthId } from "@/data/works";
import {
  CANVAS,
  CIRCLES,
  crossingPath,
  labelAnchor,
  placeCharacters,
  standouts,
  SPACING,
} from "@/lib/character-venn";
import { WORK_BY_ID } from "@/lib/graph/relations";
import { useI18n } from "@/lib/i18n";
import { motionMs } from "@/lib/motion";
import { useWide, useWider } from "@/lib/use-wide";
import { cn } from "@/lib/utils";

import { Hint } from "./hint";
import { Portrait } from "./portrait";
import { PRESSED, SIDE, SIDE_ROW, SideList } from "./side-list";
import { ZoomFab } from "./zoom-fab";

interface Props {
  currentId: string | null;
  onPick: (id: string) => void;
  cardShown: boolean;
}

const CIRCLE_BY_EARTH = new Map(CIRCLES.map((c) => [c.earth, c]));

const MAX_ZOOM = 2.5;
// Below this scale only the faces that stand out are named; the rest show
// their names when pointed at, or closer up.
const NAMES_FROM = 0.9;
// An Earth with this few people names them all at any scale.
const FEW = 6;
// Faces drawn on the canvas, in pixels (with their classes below): a lead,
// anyone else, and Stan Lee.
const FACE = { lead: 56, major: 48, quiet: 36, real: 64 };

const worksOf = (id: string) =>
  (APPEARANCES[id]?.main.length ?? 0) + (APPEARANCES[id]?.cameo?.length ?? 0);
// Everyone in at least one work, most first: the list down the left.
const BY_WORKS = CHARACTERS.filter((c) => worksOf(c.id) > 0).sort(
  (a, b) => worksOf(b.id) - worksOf(a.id),
);
// How many of an Earth's faces its row in the list shows.
const FACES_PER_EARTH = 8;

export function CharacterMap({ currentId, onPick, cardShown }: Props) {
  const { t, earthLabel, titleOf, locale } = useI18n();
  const wide = useWide();
  // The view controls line the top from `xl`.
  const wider = useWider();
  const placed = useMemo(() => placeCharacters(), []);
  const standing = useMemo(() => standouts(), []);
  const counts = useMemo(() => {
    const by = new Map<string, number>();
    for (const p of placed) by.set(p.character.earth, (by.get(p.character.earth) ?? 0) + 1);
    return by;
  }, [placed]);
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

  // An Earth picked in the list: the view goes to it and the rest dim.
  const [pickedEarth, setPickedEarth] = useState<EarthId | null>(null);
  // Who's on each Earth, its lead first, then those who stand out, then by
  // how many works they're in.
  const earths = useMemo(() => {
    const rank = (c: Character) =>
      standing.get(c.id) === "lead" ? 2 : standing.get(c.id) === "major" ? 1 : 0;
    return CIRCLES.filter((c) => (counts.get(c.earth) ?? 0) > 0)
      .map((circle) => ({
        circle,
        people: placed
          .map((p) => p.character)
          .filter((c) => c.earth === circle.earth)
          .sort((a, b) => rank(b) - rank(a) || worksOf(b.id) - worksOf(a.id)),
      }))
      .sort((a, b) => b.people.length - a.people.length);
  }, [placed, standing, counts]);

  // Fit the whole diagram in what the card, the lists and the command bar
  // leave: on a computer the lists stand either side, as on places (the
  // card takes the left when it's open).
  const side = wider ? SIDE.xl : SIDE.lg;
  const room = {
    left: wide ? (cardShown ? 544 : 24 + side + 24) : 12,
    right: wide ? (wider ? 24 : 96) + side + 24 : 12,
    // Below the card on narrow screens, the controls along the top on wide.
    top: !wide && cardShown ? 150 : wider ? 88 : 16,
    bottom: wide ? 24 : 96,
  };
  const width = window.innerWidth - room.left - room.right;
  const height = window.innerHeight - room.top - room.bottom;
  const scale = Math.min(width / CANVAS.width, height / CANVAS.height, 1);
  const x = room.left + (width - CANVAS.width * scale) / 2;
  const y = room.top + (height - CANVAS.height * scale) / 2;
  const minZoom = scale * 0.8;
  // It opens on the MCU's Earth with the nearest others round it, so a
  // first look sees Earths beside each other; fitting shows the whole.
  const home = CIRCLE_BY_EARTH.get("616")!;
  const openScale = Math.min(0.85, Math.max(scale, Math.min(width, height) / (home.r * 2.6)));
  const openX = room.left + width / 2 - home.x * openScale;
  const openY = room.top + height / 2 - home.y * openScale;
  // The scale shown, in whole percent: set only when that changes, so a
  // zoom doesn't redraw every icon on every frame. A refit (the card coming
  // or going) starts again from its own opening scale.
  const fit = `${cardShown}-${wide}-${wider}`;
  // An Earth brought to the middle of the room, as large as it fits.
  const framing = (earth: EarthId) => {
    const c = CIRCLE_BY_EARTH.get(earth)!;
    const s = Math.min(1.4, Math.min(width, height) / (c.r * 2.4));
    return { x: room.left + width / 2 - c.x * s, y: room.top + height / 2 - c.y * s, s };
  };
  const [zoomed, setZoomed] = useState({ fit, zoom: openScale });
  const zoom = zoomed.fit === fit ? zoomed.zoom : openScale;
  const named = zoom >= NAMES_FROM;
  // Zoomed out, an Earth's name alone shows, and with each lead's name it
  // keeps a readable size rather than shrinking with the diagram.
  const far = zoom < 0.75;
  const grow = (most: number) => Math.min(most, Math.max(1, 1 / zoom));

  return (
    <main
      aria-label={t.displayCharacters}
      className="h-dvh overflow-hidden hud-ground"
      style={
        {
          "--label-scale": far ? grow(1.6) : 1,
          "--lead-scale": grow(1.5),
        } as React.CSSProperties
      }
    >
      <TransformWrapper
        // Refit when the card comes or goes.
        key={fit}
        initialScale={openScale}
        initialPositionX={openX}
        initialPositionY={openY}
        minScale={minZoom}
        maxScale={MAX_ZOOM}
        onTransform={(_ref, state) => setZoomed({ fit, zoom: Math.round(state.scale * 100) / 100 })}
        limitToBounds={false}
        doubleClick={{ step: 0.6, mode: "zoomIn" }}
        wheel={{ step: 0.08 }}
        pinch={{ step: 5 }}
      >
        {(utils) => (
          <>
            <TransformComponent
              wrapperStyle={{ width: "100vw", height: "100dvh" }}
              contentStyle={{ width: CANVAS.width, height: CANVAS.height }}
            >
              <div className="relative" style={{ width: CANVAS.width, height: CANVAS.height }}>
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
                {crossings.map(({ crossing, middle }) => (
                  <div
                    key={crossing.to}
                    className="absolute z-20 -translate-1/2 rounded-full bg-marquee px-2.5 py-1 text-xs font-medium whitespace-nowrap text-background shadow-sm"
                    style={{ left: middle.x, top: middle.y }}
                  >
                    {t.crossedTo(earthLabel(crossing.to), titleOf(WORK_BY_ID.get(crossing.work)!))}
                  </div>
                ))}
                {CIRCLES.map((c) => {
                  const at = labelAnchor(c);
                  const count = counts.get(c.earth) ?? 0;
                  return (
                    <div
                      key={c.earth}
                      className={cn(
                        "absolute z-10 flex -translate-1/2 flex-col items-center text-center transition-opacity [text-shadow:0_0_6px_var(--canvas),0_0_12px_var(--canvas)]",
                        pickedEarth && pickedEarth !== c.earth && "opacity-35",
                      )}
                      style={{ left: at.x, top: at.y, scale: "var(--label-scale)" }}
                    >
                      <span className="flex items-center gap-1.5 text-sm font-semibold whitespace-nowrap">
                        <span
                          className={`size-2.5 rounded-full ${EARTH_META[c.earth].colorClass}`}
                        />
                        {earthLabel(c.earth)}
                        {count > 0 && (
                          <span className="font-mono text-xs font-normal text-muted-foreground tabular-nums">
                            {count}
                          </span>
                        )}
                      </span>
                      {/* Far out, the line about the Earth is only read out. */}
                      <span
                        className={cn(
                          "text-xs whitespace-nowrap text-muted-foreground",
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
                    onPick={onPick}
                  />
                ))}
              </div>
            </TransformComponent>
            <ZoomFab
              zoom={zoom}
              minZoom={minZoom}
              maxZoom={MAX_ZOOM}
              onZoomIn={() => utils.zoomIn(0.25, motionMs(200))}
              onZoomOut={() => utils.zoomOut(0.25, motionMs(200))}
              onFit={() => utils.setTransform(x, y, scale, motionMs(200))}
            />
            {!cardShown && !pickedEarth && <Hint>{t.charactersHint}</Hint>}
            {wide && !cardShown && (
              <SideList
                side="left"
                width={side}
                wider={wider}
                label={t.charactersMost(BY_WORKS.length)}
                icon={<Users className="size-3.5 text-marquee" aria-hidden />}
              >
                {BY_WORKS.map((character) => (
                  <li key={character.id}>
                    <PersonRow
                      character={character}
                      works={worksOf(character.id)}
                      current={character.id === currentId}
                      onPick={onPick}
                    />
                  </li>
                ))}
              </SideList>
            )}
            {wide && (
              <SideList
                side="right"
                width={side}
                wider={wider}
                label={t.charactersEarths}
                icon={<Globe2 className="size-3.5 text-marquee" aria-hidden />}
                // Clear of the zoom controls in the corner below it.
                className={wider ? "bottom-48" : undefined}
              >
                {earths.map(({ circle, people }) => {
                  const on = circle.earth === pickedEarth;
                  const label = earthLabel(circle.earth);
                  const about = t.earthHome[circle.earth];
                  return (
                    <li
                      key={circle.earth}
                      className={cn(
                        "flex flex-col gap-1.5 border-t border-tint/8 py-2 first:border-t-0",
                        on &&
                          "rounded-item border-transparent bg-marquee/10 ring-1 ring-marquee/40",
                      )}
                    >
                      <button
                        type="button"
                        aria-pressed={on}
                        onClick={() => {
                          if (on) {
                            setPickedEarth(null);
                            return;
                          }
                          setPickedEarth(circle.earth);
                          const to = framing(circle.earth);
                          utils.setTransform(to.x, to.y, to.s, motionMs(400));
                        }}
                        title={about}
                        className={cn(SIDE_ROW, "flex-col items-stretch gap-0.5 py-0.5")}
                      >
                        {/* What the Earth is leads; its number, in its color,
                            and how many live there under it. */}
                        <span className="truncate text-[0.8125rem] font-medium">
                          {about ?? label}
                        </span>
                        <span className="flex items-center gap-1.5 font-mono text-[0.6875rem] text-muted-foreground tabular-nums">
                          <span
                            aria-hidden
                            className={cn(
                              "size-1.5 shrink-0 rounded-full",
                              EARTH_META[circle.earth].colorClass,
                            )}
                          />
                          {about && <span>{label}</span>}
                          <span className="ml-auto">{t.peopleCount(people.length)}</span>
                        </span>
                      </button>
                      <ul
                        aria-label={t.peopleOn(label)}
                        className="flex items-center -space-x-1 px-1.5"
                      >
                        {people.slice(0, FACES_PER_EARTH).map((character) => {
                          const name = locale === "ja" ? character.nameJa : character.name;
                          return (
                            <li
                              key={character.id}
                              className="relative focus-within:z-10 hover:z-10"
                            >
                              <button
                                type="button"
                                onClick={() => onPick(character.id)}
                                title={name}
                                aria-label={name}
                                className="block rounded-full transition hover:scale-110 focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none"
                              >
                                <Portrait
                                  character={character}
                                  className="size-7 border-2 border-card"
                                />
                              </button>
                            </li>
                          );
                        })}
                        {people.length > FACES_PER_EARTH && (
                          <li className="pl-2.5 font-mono text-[0.6875rem] text-muted-foreground tabular-nums">
                            +{people.length - FACES_PER_EARTH}
                          </li>
                        )}
                      </ul>
                    </li>
                  );
                })}
              </SideList>
            )}
          </>
        )}
      </TransformWrapper>
    </main>
  );
}

// A row in the list of characters: their face, the name they go by, and
// how many works they're in; it opens their card.
function PersonRow({
  character,
  works,
  current,
  onPick,
}: {
  character: Character;
  works: number;
  current: boolean;
  onPick: (id: string) => void;
}) {
  const { t, locale, earthLabel } = useI18n();
  const name = locale === "ja" ? character.nameJa : character.name;
  return (
    <button
      type="button"
      onClick={() => onPick(character.id)}
      aria-pressed={current}
      className={cn(SIDE_ROW, PRESSED)}
    >
      <Portrait character={character} className="size-7 border" />
      {/* The name they go by, and under it who they are, so the two Captain
          Americas tell apart. */}
      <span aria-hidden className="flex min-w-0 flex-1 flex-col">
        <span className="truncate">{shortName(name)}</span>
        {shortName(name) !== name && (
          <span className="truncate text-[0.6875rem] text-muted-foreground">
            {name.split(/\s*[/／]\s*/)[0]}
          </span>
        )}
      </span>
      <span className="sr-only">{`${name} (${earthLabel(character.earth)})`}</span>
      <span className="shrink-0 font-mono text-muted-foreground tabular-nums">
        {t.routeCount(works)}
      </span>
    </button>
  );
}

// The name a character goes by, short enough for an icon: the last of the
// names joined with a slash ("Iron Man" for "Tony Stark / Iron Man").
function shortName(name: string) {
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
  onPick: (id: string) => void;
}) {
  const { t, locale, earthLabel } = useI18n();
  const name = locale === "ja" ? character.nameJa : character.name;
  const real = character.earth === "1218";
  const lead = standing === "lead" || real;
  const major = standing === "major";
  const face = real ? FACE.real : lead ? FACE.lead : major ? FACE.major : FACE.quiet;
  // A major figure's name joins the lead's only closer in, where they no
  // longer crowd it.
  const shown = lead || named || current;
  return (
    <button
      type="button"
      onClick={() => onPick(character.id)}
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
        <Portrait
          character={character}
          className={cn(
            "shadow-sm transition-[scale,opacity] group-hover:scale-110 group-focus-visible:ring-2 group-focus-visible:ring-marquee",
            real
              ? "size-16"
              : lead
                ? "size-14 shadow-md shadow-black/40"
                : major
                  ? "size-12 shadow-md shadow-black/30"
                  : "size-9",
            // Everyone else stays quiet, a fine edge and muted, until looked at.
            !lead &&
              !major &&
              !current &&
              "border opacity-75 saturate-[0.6] group-hover:opacity-100 group-hover:saturate-100 group-focus-visible:saturate-100",
            real &&
              "border-marquee shadow-lg shadow-marquee/30 ring-2 ring-marquee/40 ring-offset-2 ring-offset-canvas",
            current && "ring-3 ring-marquee",
          )}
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
