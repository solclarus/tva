import { Earth, Film, MapPin, Orbit, X } from "lucide-react";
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
import { toneOf } from "./icon-tones";
import { Logo } from "./logo";
import { Poster } from "./poster";
import { rightRoom, SIDE_ROW, SideCount, SideList } from "./side-list";
import { SpaceMap } from "./space-map";
import { useOutsideClose } from "./use-outside-close";
import { useTapAway } from "./use-tap-away";
import { WorkRow } from "./work-row";

interface Props {
  selectedId: string | null;
  onSelect: (id: string) => void;
  // Closes the card.
  onDeselect: () => void;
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

export function PlacesView({ selectedId, onSelect, onDeselect, cardShown }: Props) {
  const { t, titleOf, locale } = useI18n();
  const wide = useWide();
  const wider = useWider();
  const [picked, setPicked] = useState<string | null>(null);
  const focusId = selectedId;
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
  // Picking a place, or picking it again to let it go, lets go of a work
  // picked in the list too, so only the place is lit.
  const togglePlace = (key: string) => {
    setPicked((current) => (current === key ? null : key));
  };
  // A tap on space or the globe's ground lets go of everything picked.
  const tapAway = useTapAway(() => {
    setPicked(null);
    onDeselect();
  });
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

  // A work picked from a place's posters is picked in the list of works
  // (and brought into view there), as picking its row would.
  // A phone's card of a place, at the top like a work's, and closing the
  // same way: a click outside it.
  const placeCard = useRef<HTMLElement>(null);
  // On a phone, and on the widest screens where the strip of places has
  // no room for their works, a picked place's works stand in a card.
  const placeCardShown = !!shown && (!wide || wider) && !cardShown;
  useOutsideClose(placeCard, placeCardShown, shown?.key ?? "", () => setPicked(null));

  const target = useMemo<GlobeView>(() => {
    if (spot) return { lat: spot.lat, lon: spot.lon };
    if (own) return middleOf(own);
    return HOME;
  }, [spot, own]);

  // The globe as large as the room left by the card, the controls and, on
  // a computer, the list of places on the right.
  const room = {
    left: 16,
    right: wide && !wider ? rightRoom(false) : 16,
    // On the widest screens, under the bar and the strip of places.
    top: wider ? 170 : cardShown || placeCardShown ? 160 : 24,
    // On a phone the strip of places stands over the bar.
    bottom: wide ? 24 : 212,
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
      picked: s.key === picked,
      ...marked(s.key),
    })),
  ];

  // How many works' pictures a place's card on a phone's strip holds.
  const [art] = useNodeArt();
  // Posters: five, or four and the count; titles, wider: three, or two
  // and the count.
  const shownOf = (count: number) =>
    art === "logo" ? (count > 3 ? 2 : count) : count > 5 ? 4 : count;

  return (
    <main aria-label={t.displayPlaces} className="relative h-dvh overflow-hidden hud-ground">
      <div
        {...tapAway}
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
            onPin={togglePlace}
          />
        ) : (
          <SpaceMap
            // Larger than the room between the lists: the galaxy's rim may
            // run under them, as the characters' Earths do.
            size={Math.round(size * 1.3)}
            marked={ownKeys}
            picked={picked}
            onPick={(key) => {
              if (key === EARTH) {
                setPicked(null);
                setScale("earth");
                return;
              }
              togglePlace(key);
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

      {!shown &&
        !focusId &&
        scale === "earth" && (
          // On a phone, above the strip of places along the foot.
          <Hint className="bottom-56 lg:bottom-20">{t.placesHint}</Hint>
        )}

      {wider && (
        <PlaceStrip
          // The busiest places: enough to drift by, few enough to draw
          // lightly (no glass behind each chip).
          places={(scale === "earth" ? EARTH_INDEX : SPACE_INDEX).slice(0, 40)}
          picked={picked}
          onPick={togglePlace}
          label={t.placesIndex}
          ja={locale === "ja"}
        />
      )}
      {wide && !wider && (
        <SideList
          side="right"
          wider={wider}
          label={t.placesIndex}
          icon={<MapPin className="size-3.5" style={toneOf(MapPin)} aria-hidden />}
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
              // The whole tile picks the place: its name's button reaches over
              // it; only a poster, above that, opens its work instead.
              <li
                key={place.key}
                data-place={place.key}
                className={cn(
                  "relative flex flex-col gap-1.5 rounded-item py-1.5 transition-colors has-[>button:hover]:bg-tint/8",
                  on && "bg-marquee/10 ring-1 ring-marquee/40 hover:bg-marquee/10",
                )}
              >
                <button
                  type="button"
                  onClick={() => togglePlace(place.key)}
                  aria-pressed={on}
                  className={cn(
                    SIDE_ROW,
                    "py-0.5 after:absolute after:inset-0 after:rounded-item hover:bg-transparent",
                  )}
                >
                  <MapPin
                    className={cn(
                      "size-3 shrink-0",
                      on ? "text-marquee" : "text-muted-foreground/60",
                    )}
                    aria-hidden
                  />
                  <span className={cn("min-w-0 flex-1 truncate", on && "font-medium")}>{name}</span>
                  <SideCount
                    icon={Film}
                    n={place.works.length}
                    label={t.routeCount(place.works.length)}
                  />
                </button>
                <ul
                  aria-label={t.worksHere(name)}
                  className="relative z-10 flex items-center gap-1 self-start px-1.5"
                >
                  {place.works.slice(0, POSTERS_PER_PLACE).map((id) => {
                    const work = WORK_BY_ID.get(id)!;
                    return (
                      <li key={id}>
                        <button
                          type="button"
                          // A poster opens its work's card.
                          onClick={() => onSelect(id)}
                          title={titleOf(work)}
                          aria-label={titleOf(work)}
                          className="block rounded-thumb transition hover:brightness-125 focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none"
                        >
                          <Thumb work={work} poster="h-12 w-8" logo="h-7 w-13" />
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

      {!wide &&
        !shown && (
          // A phone has no side lists: the places run along the foot instead,
          // the busiest first, each with its works' pictures; one turns the
          // globe there and lists its works.
          <nav
            aria-label={t.placesIndex}
            className="absolute inset-x-0 bottom-24 z-20 flex snap-x snap-mandatory scrollbar-none gap-2 overflow-x-auto overscroll-x-contain px-4 pb-1"
          >
            {(scale === "earth" ? EARTH_INDEX : SPACE_INDEX).map((place) => {
              const name =
                "lat" in place
                  ? placeLabel(place, locale === "ja")
                  : locale === "ja"
                    ? place.nameJa
                    : place.name;
              return (
                <button
                  key={place.key}
                  type="button"
                  onClick={() => setPicked(place.key)}
                  className="flex w-52 shrink-0 snap-start flex-col gap-1.5 rounded-item hud-glass p-2 text-left focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none"
                >
                  <span className="flex items-center gap-1.5 text-xs">
                    <MapPin className="size-3 shrink-0 text-marquee" aria-hidden />
                    <span className="min-w-0 flex-1 truncate font-medium">{name}</span>
                    <span className="shrink-0 font-mono text-[0.625rem] text-muted-foreground tabular-nums">
                      {place.works.length}
                    </span>
                  </span>
                  {/* As many pictures as the card holds (fewer titles than
                      posters, which are narrower); past that, one gives way
                      to a count, so none spill onto the next card. */}
                  <span aria-hidden className="flex items-center gap-1 overflow-hidden">
                    {place.works.slice(0, shownOf(place.works.length)).map((id) => (
                      <Thumb
                        key={id}
                        work={WORK_BY_ID.get(id)!}
                        poster="h-12 w-8"
                        logo="h-8 w-14"
                      />
                    ))}
                    {place.works.length > shownOf(place.works.length) && (
                      <span className="shrink-0 pl-0.5 font-mono text-[0.625rem] text-muted-foreground tabular-nums">
                        +{place.works.length - shownOf(place.works.length)}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </nav>
        )}

      {placeCardShown && (
        <section
          ref={placeCard}
          aria-label={
            spot ? placeLabel(spot, locale === "ja") : locale === "ja" ? shown.nameJa : shown.name
          }
          className="fixed inset-x-0 top-0 z-45 mx-auto flex max-h-[50dvh] w-full flex-col gap-2 rounded-b-surface border-x-0 border-t-0 hud-glass p-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] sm:top-6 sm:w-[min(36rem,calc(100vw-2rem))] sm:rounded-surface sm:border-x sm:border-t sm:pt-3 xl:top-[calc(var(--top)+1rem)]"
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
        "relative block shrink-0 overflow-hidden rounded-thumb bg-muted ring-1 ring-tint/15",
        art === "logo" ? logo : poster,
      )}
    >
      {art === "logo" ? <Logo work={work} /> : <Poster work={work} compact />}
    </span>
  );
}

// On the widest screens the places run along the top, under the bar of the
// screen's controls: a strip of chips drifting slowly sideways (still while
// pointed at or focused, and with reduced motion, where it scrolls instead),
// each the place's name over its country and how many works are set there.
// A chip picks its place, as a pin does.
function PlaceStrip({
  places,
  picked,
  onPick,
  label,
  ja,
}: {
  places: ReadonlyArray<(typeof SPOTS)[number] | (typeof SPACE)[number]>;
  picked: string | null;
  onPick: (key: string) => void;
  label: string;
  ja: boolean;
}) {
  const chip = (place: (typeof places)[number], copy: boolean) => {
    // The main name alone, its detail ("Greenwich Village", "Sanctum")
    // moved under it beside the country.
    const full = ja ? place.nameJa : place.name;
    const [, main = full, detail] = /^(.+?)\s*[（(](.+)[）)]$/.exec(full) ?? [];
    const name = main;
    const country = "country" in place ? place.country?.[ja ? 1 : 0] : undefined;
    const sub = [
      detail,
      country && !main.includes(country) && country !== detail ? country : undefined,
    ]
      .filter(Boolean)
      .join(" · ");
    const on = place.key === picked;
    return (
      <li key={`${copy ? "copy-" : ""}${place.key}`} aria-hidden={copy || undefined}>
        <button
          type="button"
          tabIndex={copy ? -1 : undefined}
          onClick={() => onPick(place.key)}
          aria-pressed={on}
          className={cn(
            "flex h-12 shrink-0 items-center gap-3 rounded-item border border-tint/12 bg-card/90 py-1.5 pr-3 pl-3.5 text-left transition-colors hover:bg-card focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none",
            on && "ring-1 ring-marquee",
          )}
        >
          <span className="flex min-w-0 flex-col">
            <span className="text-[0.8125rem]/tight font-medium whitespace-nowrap">{name}</span>
            {sub && (
              <span className="text-[0.6875rem]/tight whitespace-nowrap text-muted-foreground">
                {sub}
              </span>
            )}
          </span>
          <span className="rounded-item bg-tint/10 px-1.5 font-mono text-[0.6875rem]/5 text-muted-foreground tabular-nums">
            {place.works.length}
          </span>
        </button>
      </li>
    );
  };
  return (
    <nav
      aria-label={label}
      className="group/strip absolute inset-x-0 top-19 z-20 overflow-hidden mask-x-from-95% mask-x-to-100% motion-reduce:overflow-x-auto"
    >
      {/* Twice over, so the drift runs on without a seam; the copy is
          hidden from screen readers and the keyboard. */}
      <ul className="flex w-max animate-[place-drift_90s_linear_infinite] gap-2 px-4 py-1 will-change-transform group-focus-within/strip:paused group-hover/strip:paused motion-reduce:animate-none">
        {places.map((place) => chip(place, false))}
        {places.map((place) => chip(place, true))}
      </ul>
    </nav>
  );
}
