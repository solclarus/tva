import { ChevronRight, Earth, Film, MapPin, Orbit, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { EARTH, PLACES, placeLabel, SPACE, spaceOf, SPOTS } from "@/data/locations";
import type { WorkNode } from "@/data/works";
import { WORK_BY_ID } from "@/lib/graph/relations";
import { useI18n } from "@/lib/i18n";
import { motionMs } from "@/lib/motion";
import { useNodeArt } from "@/lib/node-art";
import { useWide, useWider } from "@/lib/use-wide";
import { cn } from "@/lib/utils";

import { ICON_BUTTON } from "./card-buttons";
import { Segmented } from "./filter-controls";
import { Globe, middleOf, type GlobeView } from "./globe";
import { Hint } from "./hint";
import { Logo } from "./logo";
import { Poster } from "./poster";
import { SpaceMap } from "./space-map";
import { WorkRow } from "./work-row";

interface Props {
  selectedId: string | null;
  onSelect: (id: string) => void;
  cardShown: boolean;
}

// Facing the places' middle, from a little below it: their middle lies far
// north, and straight at it the globe reads as seen from above.
const MIDDLE = middleOf(SPOTS);
const HOME: GlobeView = { lat: MIDDLE.lat - 20, lon: MIDDLE.lon };

const BY_WORKS = <T extends { works: string[] }>(list: T[]) =>
  [...list].sort((a, b) => b.works.length - a.works.length);
const EARTH_INDEX = BY_WORKS(SPOTS);
const SPACE_INDEX = BY_WORKS(SPACE.filter((s) => s.key !== EARTH));
const PLACED_WORKS = [...new Set([...Object.keys(PLACES), ...SPACE.flatMap((s) => s.works)])]
  .flatMap((id) => WORK_BY_ID.get(id) ?? [])
  .sort((a, b) => a.releaseDate.localeCompare(b.releaseDate));

// Each side list's width: narrower between the sidebar and the top bar.
const SIDE = { lg: 240, xl: 288 };

export function PlacesView({ selectedId, onSelect, cardShown }: Props) {
  const { t, titleOf, locale } = useI18n();
  const wide = useWide();
  const wider = useWider();
  const [picked, setPicked] = useState<string | null>(null);
  // A work picked in the list of works: its places light and the globe
  // turns to them, but no card opens, so the list stays (its row marked).
  const [focused, setFocused] = useState<string | null>(null);
  const focusId = selectedId ?? focused;
  // Which scale: Earth's places on the globe, or the worlds in space. A
  // work set mostly off Earth opens on space, one mostly on it on the globe;
  // picking Earth in space, or switching, changes it.
  const mostlyOff = !!focusId && spaceOf(focusId).length > (PLACES[focusId]?.length ?? 0);
  const [scale, setScale] = useState<"earth" | "space">(mostlyOff ? "space" : "earth");
  const [lastFocus, setLastFocus] = useState(focusId);
  if (focusId !== lastFocus) {
    setLastFocus(focusId);
    if (focusId) setScale(mostlyOff ? "space" : "earth");
  }
  const spot = SPOTS.find((s) => s.key === picked) ?? null;
  const world = SPACE.find((s) => s.key === picked && s.key !== EARTH) ?? null;
  const shown = spot ?? world;

  const own = focusId ? PLACES[focusId] : undefined;
  const ownKeys = useMemo(
    () =>
      new Set([
        ...(own?.map((p) => `${p.lat},${p.lon},${p.name}`) ?? []),
        ...(focusId ? spaceOf(focusId).map((w) => w.key) : []),
        ...(own ? [EARTH] : []),
      ]),
    [own, focusId],
  );
  // A place picked on the globe or in space is brought into view in the
  // list of places, which is never narrowed to it.
  const placesList = useRef<HTMLOListElement>(null);
  useEffect(() => {
    if (!picked) return;
    placesList.current
      ?.querySelector(`[data-place="${CSS.escape(picked)}"]`)
      ?.scrollIntoView({ block: "nearest", behavior: motionMs(1) ? "smooth" : "auto" });
  }, [picked]);

  const target = useMemo<GlobeView>(() => {
    if (spot) return { lat: spot.lat, lon: spot.lon };
    if (own) return middleOf(own);
    return HOME;
  }, [spot, own]);

  // The globe as large as the room left by the card and the controls.
  // On a computer the lists stand either side (the card takes the left
  // when it's open).
  const side = wider ? SIDE.xl : SIDE.lg;
  const room = {
    left: wide ? (cardShown ? 544 : 24 + side + 24) : 16,
    right: wide ? (wider ? 24 : 96) + side + 24 : 16,
    top: !wide && cardShown ? 160 : wider ? 88 : 24,
    bottom: wide ? 24 : 96,
  };
  const size = Math.max(
    200,
    Math.min(
      window.innerWidth - room.left - room.right,
      window.innerHeight - room.top - room.bottom,
    ),
  );

  const marked = (key: string) => ({
    emphasis: ownKeys.has(key) || key === picked,
    dim: ownKeys.size > 0 && !ownKeys.has(key) && key !== picked,
  });
  const pins = [
    ...SPOTS.map((s) => ({
      key: s.key,
      lat: s.lat,
      lon: s.lon,
      label: placeLabel(s, locale === "ja"),
      fictional: s.fictional,
      ...marked(s.key),
    })),
  ];

  return (
    <main aria-label={t.displayPlaces} className="relative h-dvh overflow-hidden hud-ground">
      <div
        className="absolute flex items-center justify-center"
        style={{
          left: room.left,
          right: room.right,
          top: room.top,
          bottom: room.bottom,
        }}
      >
        {scale === "earth" ? (
          <Globe
            pins={pins}
            target={target}
            size={size}
            still={!!focusId || picked !== null}
            onPin={(key) => setPicked((current) => (current === key ? null : key))}
          />
        ) : (
          <SpaceMap
            size={size}
            marked={ownKeys}
            picked={picked}
            onPick={(key) => {
              if (key === EARTH) {
                setPicked(null);
                setScale("earth");
                return;
              }
              setPicked((current) => (current === key ? null : key));
            }}
          />
        )}
      </div>

      <div className="absolute top-4 left-1/2 z-20 -translate-x-1/2 lg:top-auto lg:bottom-6">
        <Segmented
          inline
          label={t.placesScale}
          value={scale}
          onChange={(next) => {
            setPicked(null);
            setScale(next);
          }}
          options={[
            { value: "earth", label: t.scaleEarth, icon: Earth },
            { value: "space", label: t.scaleSpace, icon: Orbit },
          ]}
        />
      </div>

      {!shown && !focusId && scale === "earth" && (
        <Hint className="lg:bottom-20">{t.placesHint}</Hint>
      )}

      {wide && !cardShown && (
        <SideList
          side="left"
          width={side}
          wider={wider}
          label={t.placesWorks(PLACED_WORKS.length)}
          icon={<Film className="size-3.5 text-marquee" aria-hidden />}
        >
          {PLACED_WORKS.map((work) => {
            const on = work.id === focused;
            return (
              <li key={work.id} className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setPicked(null);
                    setFocused(on ? null : work.id);
                  }}
                  aria-pressed={on}
                  className={cn(SIDE_ROW, PRESSED)}
                >
                  <Thumb work={work} poster="h-8 w-5.5" logo="h-6 w-11" />
                  <span className="min-w-0 flex-1 truncate">{titleOf(work)}</span>
                  {!on && (
                    <span className="shrink-0 font-mono text-muted-foreground tabular-nums">
                      {work.releaseDate.slice(0, 4)}
                    </span>
                  )}
                </button>
                {on && (
                  <button
                    type="button"
                    onClick={() => onSelect(work.id)}
                    className="inline-flex h-7 shrink-0 items-center gap-0.5 rounded-full border border-marquee/50 bg-marquee/10 pr-1.5 pl-2.5 text-xs transition-colors hover:bg-marquee/20 focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none"
                  >
                    {t.homeOpen}
                    <ChevronRight className="size-3.5" aria-hidden />
                  </button>
                )}
              </li>
            );
          })}
        </SideList>
      )}
      {wide && (
        <SideList
          side="right"
          width={side}
          wider={wider}
          label={t.placesIndex}
          icon={<MapPin className="size-3.5 text-marquee" aria-hidden />}
          listLabel={t.placesIndex}
          listRef={placesList}
        >
          {(scale === "earth" ? EARTH_INDEX : SPACE_INDEX).map((place) => {
            const name =
              "lat" in place
                ? placeLabel(place, locale === "ja")
                : locale === "ja"
                  ? place.nameJa
                  : place.name;
            const on = place.key === picked;
            return (
              // The place, and under it its works' posters in a row, so the
              // list says what's set there, not only how many; a poster
              // opens its work.
              <li
                key={place.key}
                data-place={place.key}
                className={cn(
                  "flex flex-col gap-1.5 rounded-item py-1.5 transition-colors",
                  on && "bg-marquee/10 ring-1 ring-marquee/40",
                )}
              >
                <button
                  type="button"
                  onClick={() => setPicked(on ? null : place.key)}
                  aria-pressed={on}
                  className={cn(SIDE_ROW, "py-0.5")}
                >
                  <MapPin
                    className={cn(
                      "size-3 shrink-0",
                      on ? "text-marquee" : "text-muted-foreground/60",
                    )}
                    aria-hidden
                  />
                  <span className={cn("min-w-0 flex-1 truncate", on && "font-medium")}>{name}</span>
                  <span className="shrink-0 font-mono text-muted-foreground tabular-nums">
                    {t.routeCount(place.works.length)}
                  </span>
                </button>
                <ul aria-label={t.worksHere(name)} className="flex items-center gap-1 px-1.5">
                  {place.works.slice(0, POSTERS_PER_PLACE).map((id) => {
                    const work = WORK_BY_ID.get(id)!;
                    return (
                      <li key={id}>
                        <button
                          type="button"
                          onClick={() => onSelect(id)}
                          title={titleOf(work)}
                          aria-label={titleOf(work)}
                          className="block rounded-xs transition hover:brightness-125 focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none"
                        >
                          <Thumb work={work} poster="h-9 w-6" logo="h-6 w-11" />
                        </button>
                      </li>
                    );
                  })}
                  {place.works.length > POSTERS_PER_PLACE && (
                    <li className="pl-0.5 font-mono text-[10px] text-muted-foreground tabular-nums">
                      +{place.works.length - POSTERS_PER_PLACE}
                    </li>
                  )}
                </ul>
              </li>
            );
          })}
        </SideList>
      )}

      {shown && !wide && (
        <section
          aria-label={
            spot ? placeLabel(spot, locale === "ja") : locale === "ja" ? shown.nameJa : shown.name
          }
          className="absolute right-4 bottom-24 z-20 flex max-h-[45dvh] w-[min(22rem,calc(100vw-2rem))] flex-col gap-2 rounded-surface hud-glass p-3 lg:right-28 lg:bottom-6"
        >
          <header className="flex items-center gap-2">
            <MapPin
              className="size-4 shrink-0 text-marquee drop-shadow-[0_0_4px_currentColor]"
              aria-hidden
            />
            <h2 className="min-w-0 flex-1 truncate text-sm font-semibold">
              {spot
                ? placeLabel(spot, locale === "ja")
                : locale === "ja"
                  ? shown.nameJa
                  : shown.name}
            </h2>
            {spot?.fictional && (
              <span className="shrink-0 rounded-full border border-tint/15 px-1.5 text-[0.6875rem]/4 text-muted-foreground">
                {t.fictionalPlace}
              </span>
            )}
            <button
              type="button"
              onClick={() => setPicked(null)}
              className={ICON_BUTTON}
              aria-label={t.close}
            >
              <X className="size-4" />
            </button>
          </header>
          <ol
            aria-label={t.worksHere(locale === "ja" ? shown.nameJa : shown.name)}
            className="flex min-h-0 flex-col gap-1 overflow-y-auto overscroll-contain"
          >
            {shown.works.map((id) => {
              const work = WORK_BY_ID.get(id)!;
              return (
                <WorkRow
                  key={id}
                  work={work}
                  selected={id === selectedId}
                  onSelect={() => {
                    setPicked(null);
                    onSelect(id);
                  }}
                  id={`place-${id}`}
                />
              );
            })}
          </ol>
        </section>
      )}
    </main>
  );
}

// How many of a place's posters its row in the list shows.
const POSTERS_PER_PLACE = 7;

// A work's picture in the side lists: its poster, or its title logo on a
// wider tile, as Settings has it.
function Thumb({ work, poster, logo }: { work: WorkNode; poster: string; logo: string }) {
  const [art] = useNodeArt();
  return (
    <span
      className={cn(
        "relative block shrink-0 overflow-hidden rounded-xs bg-muted ring-1 ring-tint/15",
        art === "logo" ? logo : poster,
      )}
    >
      {art === "logo" ? <Logo work={work} /> : <Poster work={work} compact />}
    </span>
  );
}

// A list row that's picked: lit, as the globe turns to it.
const PRESSED =
  "aria-pressed:bg-marquee/10 aria-pressed:font-medium aria-pressed:ring-1 aria-pressed:ring-marquee/40";

const SIDE_ROW =
  "flex w-full items-center gap-2 rounded-item px-1.5 py-1 text-left text-xs transition-colors hover:bg-tint/8 focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none";

function SideList({
  side,
  width,
  wider = false,
  label,
  icon,
  listLabel,
  listRef,
  children,
}: {
  side: "left" | "right";
  width: number;
  wider?: boolean;
  label: string;
  icon: React.ReactNode;
  listLabel?: string;
  listRef?: React.Ref<HTMLOListElement>;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-label={label}
      style={{ width }}
      className={cn(
        "absolute bottom-6 z-20 flex flex-col gap-2 rounded-surface hud-glass p-3",
        // Below the top bar where it lines the top (xl); else from the top.
        side === "left" ? "left-6" : wider ? "right-6" : "right-28",
        wider ? "top-24" : "top-6",
      )}
    >
      <h2 className="flex items-center gap-2 text-xs font-medium">
        {icon}
        <span className="min-w-0 truncate">{label}</span>
      </h2>
      <ol
        ref={listRef}
        aria-label={listLabel ?? label}
        className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain"
      >
        {children}
      </ol>
    </section>
  );
}
