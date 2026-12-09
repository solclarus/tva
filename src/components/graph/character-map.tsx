import { Film, Globe2, Users } from "lucide-react";
import { useMemo } from "react";

import { CHARACTERS, type Character } from "@/data/characters";
import { EARTH_META, type EarthId } from "@/data/works";
import { CIRCLES, placeCharacters, standouts } from "@/lib/character-venn";
import { metCharacters, worksCount } from "@/lib/characters";
import { useI18n } from "@/lib/i18n";
import { useWide, useWider } from "@/lib/use-wide";
import { cn } from "@/lib/utils";
import { useWatched } from "@/lib/watched";

import { EarthCircles, shortName } from "./earth-circles";
import { Hint } from "./hint";
import { Portrait } from "./portrait";
import { CARD_ROOM, PRESSED, rightRoom, SIDE_ROW, SideCount, SideList } from "./side-list";

interface Props {
  currentId: string | null;
  onPick: (id: string) => void;
  // Closes the card.
  onDeselect: () => void;
  // The Earth focused: its people's card is open. Picking one opens that
  // card; picking it again closes it.
  pickedEarth: EarthId | null;
  onPickEarth: (earth: EarthId | null) => void;
  cardShown: boolean;
}

// What the card, the lists and the command bar leave of the screen, in
// pixels from each edge.
export interface Room {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

// Everyone in at least one work, most first: the list down the left.
const BY_WORKS = CHARACTERS.filter((c) => worksCount(c.id) > 0).sort(
  (a, b) => worksCount(b.id) - worksCount(a.id),
);
// How many of an Earth's faces its row in the list shows.
const FACES_PER_EARTH = 8;

export function CharacterMap({
  currentId,
  onPick,
  onDeselect,
  pickedEarth,
  onPickEarth,
  cardShown,
}: Props) {
  const { t, earthLabel, locale } = useI18n();
  const wide = useWide();
  // The view controls line the top from `xl`.
  const wider = useWider();
  const watched = useWatched();
  const met = useMemo(() => (watched.size > 0 ? metCharacters(watched) : null), [watched]);
  const placed = useMemo(() => placeCharacters(), []);
  const standing = useMemo(() => standouts(), []);
  const counts = useMemo(() => {
    const by = new Map<string, number>();
    for (const p of placed) by.set(p.character.earth, (by.get(p.character.earth) ?? 0) + 1);
    return by;
  }, [placed]);

  // Who's on each Earth, its lead first, then those who stand out, then by
  // how many works they're in.
  const earths = useMemo(() => {
    const rank = (c: Character) =>
      standing.get(c.id) === "lead" ? 2 : standing.get(c.id) === "major" ? 1 : 0;
    return CIRCLES.filter((c) => (counts.get(c.earth) ?? 0) > 0)
      .map(({ earth }) => ({
        earth,
        people: placed
          .map((p) => p.character)
          .filter((c) => c.earth === earth)
          .sort((a, b) => rank(b) - rank(a) || worksCount(b.id) - worksCount(a.id)),
      }))
      .sort((a, b) => b.people.length - a.people.length);
  }, [placed, standing, counts]);

  // On a computer the lists stand either side, as on places (the card
  // takes the left when it's open).
  const room: Room = {
    left: wide ? CARD_ROOM : 12,
    right: wide ? rightRoom(wider) : 12,
    // Below the card on narrow screens, the controls along the top on wide.
    top: !wide && cardShown ? 150 : wider ? 88 : 16,
    bottom: wide ? 24 : 96,
  };
  // Refit when the card comes or goes.
  const fitKey = `${cardShown}-${wide}-${wider}`;

  return (
    <main aria-label={t.displayCharacters} className="relative h-dvh overflow-hidden hud-ground">
      <EarthCircles
        room={room}
        placed={placed}
        standing={standing}
        counts={counts}
        met={met}
        currentId={currentId}
        pickedEarth={pickedEarth}
        onPick={onPick}
        onPickEarth={onPickEarth}
        onTapAway={onDeselect}
        fitKey={fitKey}
      />

      {/* On a phone, above the strip of Earths along the foot. */}
      {!cardShown && !pickedEarth && (
        <Hint className="bottom-56 lg:bottom-6">{t.charactersHint}</Hint>
      )}

      {!wide &&
        !cardShown && (
          // A phone has no side lists: the Earths run along the foot instead,
          // the most crowded first, each with a few of its faces; one is
          // focused as from the list on a computer.
          <nav
            aria-label={t.charactersEarths}
            className="absolute inset-x-0 bottom-24 z-20 flex snap-x snap-mandatory scrollbar-none gap-2 overflow-x-auto overscroll-x-contain px-4 pb-1"
          >
            {earths.map(({ earth, people }) => (
              <button
                key={earth}
                type="button"
                aria-pressed={earth === pickedEarth}
                onClick={() => onPickEarth(earth === pickedEarth ? null : earth)}
                className="flex w-52 shrink-0 snap-start flex-col gap-1.5 rounded-item hud-glass p-2 text-left focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none aria-pressed:ring-1 aria-pressed:ring-marquee/60"
              >
                <span className="flex items-center gap-1.5 text-xs">
                  <span
                    aria-hidden
                    className={cn("size-2 shrink-0 rounded-full", EARTH_META[earth].colorClass)}
                  />
                  <span className="min-w-0 flex-1 truncate font-medium">{earthLabel(earth)}</span>
                  <span className="shrink-0 font-mono text-[0.625rem] text-muted-foreground tabular-nums">
                    {people.length}
                  </span>
                </span>
                <span aria-hidden className="flex -space-x-1.5">
                  {people.slice(0, 6).map((character) => (
                    <Portrait
                      key={character.id}
                      character={character}
                      className="size-7 border-2 border-card"
                    />
                  ))}
                </span>
              </button>
            ))}
          </nav>
        )}

      {wide && !cardShown && (
        <SideList
          side="left"
          wider={wider}
          label={t.charactersMost(BY_WORKS.length)}
          icon={<Users className="size-3.5 text-marquee" aria-hidden />}
        >
          {BY_WORKS.map((character) => (
            <li key={character.id}>
              <PersonRow
                character={character}
                works={worksCount(character.id)}
                current={character.id === currentId}
                unmet={!!met && !met.has(character.id)}
                onPick={onPick}
              />
            </li>
          ))}
        </SideList>
      )}
      {wide && (
        <SideList
          side="right"
          wider={wider}
          label={t.charactersEarths}
          icon={<Globe2 className="size-3.5 text-marquee" aria-hidden />}
          // Clear of the zoom controls in the corner below it.
          className={wider ? "bottom-48" : undefined}
        >
          {earths.map(({ earth, people }) => {
            const on = earth === pickedEarth;
            const label = earthLabel(earth);
            const about = t.earthHome[earth];
            const metHere = met ? people.filter((c) => met.has(c.id)).length : null;
            return (
              <li
                key={earth}
                // The whole tile picks the Earth: its name's button reaches
                // over it; only a face, above that, opens that person instead.
                className={cn(
                  "relative flex flex-col gap-1.5 border-t border-tint/8 py-2 first:border-t-0 has-[>button:hover]:bg-tint/8",
                  on && "rounded-item border-transparent bg-marquee/10 ring-1 ring-marquee/40",
                )}
              >
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => onPickEarth(on ? null : earth)}
                  title={about}
                  className={cn(
                    SIDE_ROW,
                    "flex-col items-stretch gap-0.5 py-0.5 after:absolute after:inset-0 after:rounded-item hover:bg-transparent",
                  )}
                >
                  {/* The Earth by number, in its color, then what it is, and
                      how many live there; the rest is the card's. */}
                  <span className="flex items-center gap-2">
                    <span
                      aria-hidden
                      className={cn("size-2 shrink-0 rounded-full", EARTH_META[earth].colorClass)}
                    />
                    <span className="shrink-0 text-[0.8125rem] font-medium">{label}</span>
                    {about && (
                      <span className="min-w-0 flex-1 truncate text-muted-foreground">{about}</span>
                    )}
                    <SideCount
                      icon={Users}
                      className="ml-auto"
                      n={metHere === null ? people.length : `${metHere}/${people.length}`}
                      label={
                        metHere === null
                          ? t.peopleCount(people.length)
                          : t.metOf(metHere, people.length)
                      }
                    />
                  </span>
                </button>
                <ul
                  aria-label={t.peopleOn(label)}
                  className="relative z-10 flex items-center -space-x-1 self-start px-1.5"
                >
                  {people.slice(0, FACES_PER_EARTH).map((character) => {
                    const name = locale === "ja" ? character.nameJa : character.name;
                    return (
                      <li key={character.id} className="relative focus-within:z-10 hover:z-10">
                        <button
                          type="button"
                          onClick={() => onPick(character.id)}
                          title={name}
                          aria-label={name}
                          className="block rounded-full transition hover:scale-110 focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none"
                        >
                          <Portrait
                            character={character}
                            className={cn(
                              "size-7 border-2 border-card",
                              met && !met.has(character.id) && "opacity-40 grayscale",
                            )}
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
    </main>
  );
}

// A row in the list of characters: their face, the name they go by, and
// how many works they're in; it opens their card.
function PersonRow({
  character,
  works,
  current,
  unmet,
  onPick,
}: {
  character: Character;
  works: number;
  current: boolean;
  // In none of the works watched yet.
  unmet: boolean;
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
      <Portrait
        character={character}
        className={cn("size-7 border", unmet && "opacity-40 grayscale")}
      />
      {/* The name they go by, and under it who they are, so the two Captain
          Americas tell apart. */}
      <span aria-hidden className={cn("flex min-w-0 flex-1 flex-col", unmet && "opacity-60")}>
        <span className="truncate">{shortName(name)}</span>
        {shortName(name) !== name && (
          <span className="truncate text-[0.6875rem] text-muted-foreground">
            {name.split(/\s*[/／]\s*/)[0]}
          </span>
        )}
      </span>
      <span className="sr-only">{`${name} (${earthLabel(character.earth)})`}</span>
      <SideCount icon={Film} n={works} label={t.routeCount(works)} />
    </button>
  );
}
