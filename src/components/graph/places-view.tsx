import { Building2, Earth, Film, MapPin, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import {
  byEarthOrder,
  CITIES,
  type CityId,
  EARTH,
  GLOBE_SPOTS,
  globeSpotsOf,
  onEarth,
  placeLabel,
  placeParts,
  SPACE,
  spaceOf,
  SPOTS,
  type Spot,
} from "@/data/locations";
import type { EarthId } from "@/data/works";
import { WORK_BY_ID } from "@/lib/graph/relations";
import { useI18n } from "@/lib/i18n";
import { motionMs } from "@/lib/motion";
import { flatOf, isFlat, usePlacesScale } from "@/lib/places-scale";
import { useSize } from "@/lib/use-size";
import { useWide, useWider } from "@/lib/use-wide";
import { cn } from "@/lib/utils";

import { ICON_BUTTON } from "./card-buttons";
import { earthColor } from "./earth-colors";
import { Segmented } from "./filter-controls";
import { FlatMap, type FlatMapHandle } from "./flat-map";
import { Globe, middleOf, type GlobeView } from "./globe";
import { Hint } from "./hint";
import { toneOf } from "./icon-tones";
import { EarthTag } from "./medium-badge";
import { PlaceEarths } from "./place-earths";
import { rightRoom, SIDE_ROW, SideCount, SideList } from "./side-list";
import { SpaceMap } from "./space-map";
import { useDrift } from "./use-drift";
import { useOutsideClose } from "./use-outside-close";
import { useTapAway } from "./use-tap-away";
import { WorkTile } from "./work-row";
import { WorkThumb } from "./work-thumb";

interface Props {
  selectedId: string | null;
  onSelect: (id: string) => void;
  // Closes the card.
  onDeselect: () => void;
  cardShown: boolean;
}

// Facing the places' middle, from a little below it: their middle lies far
// north, and straight at it the globe reads as seen from above.
const MIDDLE = middleOf(GLOBE_SPOTS);
const HOME: GlobeView = { lat: MIDDLE.lat - 20, lon: MIDDLE.lon };

const BY_WORKS = <T extends { works: string[] }>(list: T[]) =>
  [...list].sort((a, b) => b.works.length - a.works.length);
const SPACE_INDEX = BY_WORKS(SPACE.filter((s) => s.key !== EARTH));

export function PlacesView({ selectedId, onSelect, onDeselect, cardShown }: Props) {
  const { t, titleOf, locale } = useI18n();
  const wide = useWide();
  const wider = useWider();
  const main = useRef<HTMLElement>(null);
  const screen = useSize(main);
  const [picked, setPicked] = useState<string | null>(null);
  // The one Earth shown, or null for them all.
  const [earth, setEarth] = useState<EarthId | null>(null);
  const focusId = selectedId;
  // Which scale: the flat map (the world, or a city on it close up),
  // Earth's places on the globe, or the worlds in space. A work set mostly
  // off Earth opens on space; one mostly on it on the globe, or on the map
  // if that's what's shown. Picking Earth in space, or switching, changes it.
  const [scale, setScale] = usePlacesScale();
  const flat = isFlat(scale);
  const map = useRef<FlatMapHandle>(null);
  const scaleFor = (work: string) => {
    if (spaceOf(work).length > globeSpotsOf(work).length) return "space";
    return flat ? scale : "earth";
  };
  useEffect(() => {
    if (focusId) setScale(scaleFor(focusId));
    // Once, as the screen opens; later changes of focus are handled below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [lastFocus, setLastFocus] = useState(focusId);
  if (focusId !== lastFocus) {
    setLastFocus(focusId);
    if (focusId) setScale(scaleFor(focusId));
  }
  // Picking a place, or picking it again to let it go, lets go of a work
  // picked in the list too, so only the place is lit.
  const togglePlace = (key: string) => {
    setPicked((current) => (current === key ? null : key));
  };
  // A tap on space or the globe's ground lets go of everything picked.
  const letGo = () => {
    setPicked(null);
    onDeselect();
  };
  const tapAway = useTapAway(letGo);
  // The places at this scale, as the Earth shown has them.
  const everySpot = flat ? SPOTS : GLOBE_SPOTS;
  const earths = [...new Set(everySpot.flatMap((s) => s.earths.map((e) => e.earth)))].sort(
    byEarthOrder,
  );
  const only = earth && earths.includes(earth) ? earth : null;
  const narrowed = (list: Spot[]) => (only ? list.flatMap((s) => onEarth(s, only) ?? []) : list);
  const spots = narrowed(everySpot);
  // On the map a city is one pin from afar, its parts from near.
  const cityPins = narrowed(GLOBE_SPOTS.filter((s) => s.city));
  const index = scale === "space" ? SPACE_INDEX : BY_WORKS(spots);
  const changeScale = (next: typeof scale) => {
    setPicked(null);
    setScale(next);
  };
  const spot = [...spots, ...cityPins].find((s) => s.key === picked) ?? null;
  // The map moves to a work's places as the globe turns to them.
  const focusPlaces = focusId ? SPOTS.filter((s) => s.works.includes(focusId)) : [];
  useEffect(() => {
    if (focusPlaces.length > 0) map.current?.show(focusPlaces);
    // Only a new work moves it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusId]);
  // A place picked from the list comes into sight.
  const pickFromList = (key: string) => {
    const place = spots.find((s) => s.key === key);
    if (place && key !== picked) map.current?.show(place.city ?? [place]);
    togglePlace(key);
  };
  const world = SPACE.find((s) => s.key === picked && s.key !== EARTH) ?? null;
  const shown = spot ?? world;

  const own = focusId ? globeSpotsOf(focusId) : [];
  const ownKeys = new Set(
    focusId
      ? [
          ...[...SPOTS, ...own].filter((s) => s.works.includes(focusId)).map((s) => s.key),
          ...spaceOf(focusId).map((w) => w.key),
          ...(own.length > 0 ? [EARTH] : []),
        ]
      : [],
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

  const target: GlobeView = spot
    ? { lat: spot.lat, lon: spot.lon }
    : own.length > 0
      ? middleOf(own)
      : HOME;

  // The globe as large as the room left by the card, the controls and, on
  // a computer, the list of places on the right.
  const room = {
    left: 16,
    right: wide && !wider ? rightRoom(false) : 16,
    // On the widest screens, under the bar and the strip of places. A card
    // opening over it leaves it be: the globe keeps its size, so picking a
    // place never resizes (and redraws) it.
    top: wider ? 170 : 24,
    // Over the row of Earths along the foot, which space doesn't have.
    bottom: (wide ? 24 : 96) + (scale === "space" ? 0 : 40),
  };
  const size = Math.max(
    200,
    Math.min(
      window.innerWidth - room.left - room.right,
      window.innerHeight - room.top - room.bottom,
    ),
  );

  // The cities' own bar, under the strip of places on the widest screens
  // and under the bar that names the page on a phone.
  const cityBarTop = wider ? 136 : 16;

  const marked = (key: string) => ({
    emphasis: ownKeys.has(key) || key === picked,
    dim: ownKeys.size > 0 && !ownKeys.has(key) && key !== picked,
  });
  // In order of how readily each is named where names crowd: the quietest
  // first, the busiest and what's selected last (named first; see Globe).
  const pins = spots
    .map((s) => ({
      key: s.key,
      lat: s.lat,
      lon: s.lon,
      label: placeLabel(s, locale === "ja"),
      name: placeParts(s, locale === "ja").name,
      fictional: s.fictional,
      colors: s.earths.map((e) => earthColor(e.earth)),
      picked: s.key === picked,
      ...marked(s.key),
      busy: s.works.length,
    }))
    .sort((a, b) => Number(a.emphasis) - Number(b.emphasis) || a.busy - b.busy);

  const placeEarths = (at: Spot) => ({
    spot: at,
    name: placeParts(at, locale === "ja").name,
    selectedId,
    onSelect: (id: string) => {
      setPicked(null);
      onSelect(id);
    },
  });
  // From a city's pin on the globe, the way into its own map.
  const cityHere = spot?.key.startsWith("city:") && spot.city;
  const openCity = cityHere && (
    <button
      type="button"
      onClick={() => {
        map.current?.show(cityHere);
        changeScale(cityHere);
      }}
      className="flex items-center justify-center gap-2 rounded-item border border-marquee/40 bg-marquee/10 px-3 py-2 text-xs font-medium transition-colors hover:bg-marquee/20 focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none"
    >
      <Building2 className="size-4 text-marquee" aria-hidden />
      {t.openCity(locale === "ja" ? CITIES[cityHere].nameJa : CITIES[cityHere].name)}
    </button>
  );

  return (
    <main
      ref={main}
      aria-label={t.displayPlaces}
      className="relative isolate h-dvh overflow-hidden hud-ground"
    >
      {flat ? (
        screen.width > 0 && (
          <FlatMap
            ref={map}
            spots={spots}
            cityPins={cityPins}
            screen={screen}
            room={{ ...room, top: wider ? 188 : cityBarTop + 56 }}
            open={focusPlaces.length > 0 ? focusPlaces : scale}
            marked={ownKeys}
            picked={picked}
            onPick={togglePlace}
            onTapAway={letGo}
            onAt={setScale}
          />
        )
      ) : (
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
          {scale !== "space" ? (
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
                  changeScale("earth");
                  return;
                }
                togglePlace(key);
              }}
            />
          )}
        </div>
      )}

      {flat && (
        // Where the map is looking, and the way to the rest: the globe, the
        // whole world, each city close up.
        <div
          className="absolute left-4 z-20 flex items-center gap-1 rounded-full hud-glass p-1"
          style={{ top: cityBarTop }}
        >
          <button
            type="button"
            onClick={() => changeScale("earth")}
            className={ICON_BUTTON}
            aria-label={t.backToGlobe}
            title={t.backToGlobe}
          >
            <Earth className="size-4" />
          </button>
          <Segmented<"map" | CityId>
            inline
            label={t.cities}
            value={flatOf(scale)}
            onChange={(next) => {
              map.current?.show(next);
              changeScale(next);
            }}
            options={[
              { value: "map", label: t.worldMap },
              ...(Object.keys(CITIES) as CityId[]).map((id) => ({
                value: id,
                label: locale === "ja" ? CITIES[id].nameJa : CITIES[id].name,
              })),
            ]}
          />
        </div>
      )}

      {scale !== "space" && (
        // The Earths with places here, each in its color: one shows its
        // places alone, and again every Earth's.
        <nav
          aria-label={t.placesEarths}
          style={wide && !wider ? { right: room.right } : undefined}
          className="absolute inset-x-0 bottom-24 z-20 scrollbar-none overflow-x-auto overscroll-x-contain mask-x-from-97% lg:bottom-5 xl:right-16"
        >
          <ul className="mx-auto flex w-max gap-1 px-4 py-1">
            {earths.map((id) => (
              <li key={id}>
                <button
                  type="button"
                  aria-pressed={id === only}
                  title={t.earthHome[id]}
                  onClick={() => setEarth(id === only ? null : id)}
                  className={cn(
                    "block rounded-thumb bg-card/90 transition-opacity focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none aria-pressed:ring-1 aria-pressed:ring-marquee",
                    only && id !== only && "opacity-60 hover:opacity-100",
                  )}
                >
                  <EarthTag earth={id} />
                </button>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {!shown && !focusId && scale !== "space" && (
        <Hint className="bottom-34 lg:bottom-16">{t.placesHint}</Hint>
      )}

      {wider && (
        <PlaceStrip
          // The busiest places: enough to drift by, few enough to draw
          // lightly (no glass behind each chip).
          places={index.slice(0, 40)}
          picked={picked}
          onPick={scale === "space" ? togglePlace : pickFromList}
          label={t.placesIndex}
          ja={locale === "ja"}
        />
      )}
      {wide && !wider && (
        <SideList
          side="right"
          wider={wider}
          label={t.placesIndex}
          icon={<MapPin className="size-4" style={toneOf(MapPin)} aria-hidden />}
          listLabel={t.placesIndex}
          listRef={placesList}
        >
          {index.map((place) => {
            const name =
              "lat" in place
                ? flat
                  ? placeParts(place, locale === "ja").name
                  : placeLabel(place, locale === "ja")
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
                  "relative flex flex-col gap-2 rounded-item py-2 transition-colors has-[>button:hover]:bg-tint/8",
                  on && "bg-marquee/10 ring-1 ring-marquee/40 hover:bg-marquee/10",
                )}
              >
                <button
                  type="button"
                  onClick={() => (flat ? pickFromList : togglePlace)(place.key)}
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
                {on && spot ? (
                  <div className="relative z-10 flex flex-col gap-3 px-2">
                    {openCity}
                    <PlaceEarths {...placeEarths(spot)} />
                  </div>
                ) : (
                  <ul
                    aria-label={t.worksHere(name)}
                    className="relative z-10 flex items-center gap-1 self-start px-2"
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
                            <WorkThumb work={work} poster="h-12 w-8" logo="h-7 w-13" />
                          </button>
                        </li>
                      );
                    })}
                    {place.works.length > POSTERS_PER_PLACE && (
                      <li className="pl-0.5 numeric text-xs text-muted-foreground">
                        +{place.works.length - POSTERS_PER_PLACE}
                      </li>
                    )}
                  </ul>
                )}
              </li>
            );
          })}
        </SideList>
      )}

      {placeCardShown && (
        <section
          ref={placeCard}
          aria-label={
            spot ? placeLabel(spot, locale === "ja") : locale === "ja" ? shown.nameJa : shown.name
          }
          className="fixed inset-x-0 top-0 z-45 mx-auto flex w-full flex-col gap-2 rounded-b-surface border-x-0 border-t-0 hud-glass p-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] sm:top-6 sm:w-[min(36rem,calc(100vw-2rem))] sm:rounded-surface sm:border-x sm:border-t sm:pt-3 xl:top-[calc(var(--top)+1rem)] xl:right-4 xl:left-auto xl:mx-0 xl:w-(--side-width)"
        >
          <header className="flex items-center gap-2">
            <MapPin className="size-4 shrink-0 text-marquee" aria-hidden />
            {/* The city, its detail and country under it: no brackets. */}
            <h2 className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-xs font-semibold">
                {placeParts(spot ?? shown, locale === "ja").name}
              </span>
              {placeParts(spot ?? shown, locale === "ja").sub && (
                <span className="truncate text-xs font-normal text-muted-foreground">
                  {placeParts(spot ?? shown, locale === "ja").sub}
                </span>
              )}
            </h2>
            {spot?.fictional && (
              <span className="shrink-0 rounded-full border border-tint/15 px-2 text-xs/4 text-muted-foreground">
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
          {spot ? (
            <div className="flex max-h-[50dvh] flex-col gap-3 overflow-y-auto overscroll-contain xl:max-h-[calc(100dvh-var(--top)-18rem)]">
              {openCity}
              <PlaceEarths {...placeEarths(spot)} />
            </div>
          ) : (
            <ol
              aria-label={t.worksHere(locale === "ja" ? shown.nameJa : shown.name)}
              // Side by side, as tiles: its poster, title and year.
              className="-mx-1 flex snap-x scrollbar-none gap-1 overflow-x-auto overscroll-x-contain px-1 pb-1 [&>li]:w-24 [&>li]:shrink-0 [&>li]:snap-start"
            >
              {shown.works.map((id) => {
                const work = WORK_BY_ID.get(id)!;
                return (
                  <WorkTile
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
          )}
        </section>
      )}
    </main>
  );
}

// How many of a place's posters its row in the list shows.
const POSTERS_PER_PLACE = 7;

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
  const drift = useDrift<HTMLElement>();
  const chip = (place: (typeof places)[number], copy: boolean) => {
    const { name, sub } = placeParts({ country: undefined, ...place }, ja);
    const on = place.key === picked;
    return (
      <li key={`${copy ? "copy-" : ""}${place.key}`} aria-hidden={copy || undefined}>
        <button
          type="button"
          tabIndex={copy ? -1 : undefined}
          onClick={() => onPick(place.key)}
          aria-pressed={on}
          className={cn(
            "flex h-12 shrink-0 items-center gap-3 rounded-item border border-tint/12 bg-card/90 py-2 pr-3 pl-4 text-left transition-colors hover:bg-card focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none",
            on && "ring-1 ring-marquee",
          )}
        >
          <span className="flex min-w-0 flex-col">
            <span className="text-xs/tight font-medium whitespace-nowrap">{name}</span>
            {sub && (
              <span className="text-xs/tight whitespace-nowrap text-muted-foreground">{sub}</span>
            )}
          </span>
          <span className="rounded-item bg-tint/10 px-2 numeric text-xs/5 text-muted-foreground">
            {place.works.length}
          </span>
        </button>
      </li>
    );
  };
  return (
    <nav
      ref={drift}
      aria-label={label}
      className="absolute inset-x-0 top-19 z-20 scrollbar-none overflow-x-auto overscroll-x-contain mask-x-from-95% mask-x-to-100%"
    >
      {/* Twice over, so the drift runs on without a seam; the copy is
          hidden from screen readers and the keyboard. */}
      <ul className="flex w-max gap-2 px-4 py-1">
        {places.map((place) => chip(place, false))}
        {places.map((place) => chip(place, true))}
      </ul>
    </nav>
  );
}
