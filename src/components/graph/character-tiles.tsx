import { useMemo } from "react";

import { CHARACTERS, type Character } from "@/data/characters";
import { EARTH_META, type EarthId } from "@/data/works";
import { metCharacters, peopleOf, worksCount } from "@/lib/characters";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useWatched } from "@/lib/watched";

import { Portrait } from "./portrait";

// Every Earth's people, the most crowded Earth first, each its lead first
// (as on the diagram): a face large, the name and how many works they're
// in under it. Picking one opens their card. Once anything is watched,
// those not met yet are dim, as on the diagram.
export function CharacterTiles({
  currentId,
  onPick,
}: {
  currentId: string | null;
  onPick: (id: string) => void;
}) {
  const { t, earthLabel, locale } = useI18n();
  const watched = useWatched();
  const met = useMemo(() => (watched.size > 0 ? metCharacters(watched) : null), [watched]);
  const earths = useMemo(() => {
    const counts = new Map<EarthId, number>();
    for (const c of CHARACTERS) counts.set(c.earth, (counts.get(c.earth) ?? 0) + 1);
    return [...counts.keys()]
      .sort((a, b) => (a === "616" ? -1 : b === "616" ? 1 : counts.get(b)! - counts.get(a)!))
      .map((earth) => ({ earth, people: peopleOf(earth) }));
  }, []);
  const name = (c: Character) => (locale === "ja" ? c.nameJa : c.name);

  return (
    <main
      aria-label={t.displayCharacters}
      className="h-dvh overflow-y-auto overscroll-contain hud-ground px-4 pt-6 pb-28 sm:px-6 lg:pt-20 lg:pr-28 lg:pb-10 xl:pt-24 xl:pr-6"
    >
      {/* Earth-616 takes a row of its own; the smaller Earths share rows,
          each as wide as its people need (a tile and its gap apiece). */}
      <div className="mx-auto flex max-w-6xl flex-wrap gap-x-6 gap-y-8">
        {earths.map(({ earth, people }) => (
          <section
            key={earth}
            aria-label={earthLabel(earth)}
            className="min-w-40"
            style={
              earth === "616"
                ? { flexBasis: "100%" }
                : { flexGrow: people.length, flexBasis: `${people.length * 6.25}rem` }
            }
          >
            <h2 className="mb-3 flex flex-col gap-0.5 border-b border-tint/10 pb-2 text-xs">
              <span className="flex items-center gap-2">
                <span
                  aria-hidden
                  className={cn("size-2 rounded-full", EARTH_META[earth].colorClass)}
                />
                <span className="font-medium">{earthLabel(earth)}</span>
                <span className="ml-auto shrink-0 font-mono text-muted-foreground tabular-nums">
                  {people.length}
                </span>
              </span>
              {/* Two lines' room, so Earths sharing a row line their people up. */}
              <span
                className={cn(
                  "pl-4 text-muted-foreground",
                  earth !== "616" && "line-clamp-2 min-h-[2lh]",
                )}
              >
                {t.earthHome[earth]}
              </span>
            </h2>
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-3">
              {people.map((character) => {
                const unmet = !!met && !met.has(character.id);
                return (
                  <li key={character.id}>
                    <button
                      type="button"
                      onClick={() => onPick(character.id)}
                      aria-pressed={character.id === currentId}
                      className={cn(
                        "group flex w-full flex-col items-center gap-1.5 rounded-item p-1.5 text-center transition-colors hover:bg-tint/8 focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none aria-pressed:bg-marquee/10 aria-pressed:ring-1 aria-pressed:ring-marquee/50",
                        unmet && "opacity-45",
                      )}
                    >
                      <Portrait
                        character={character}
                        className={cn(
                          "size-16 border-2",
                          unmet && "grayscale",
                          character.id === currentId ? "border-marquee" : "border-card",
                        )}
                      />
                      <span className="line-clamp-2 text-xs/snug font-medium">
                        {name(character)}
                      </span>
                      <span className="font-mono text-[0.625rem] text-muted-foreground tabular-nums">
                        {t.appearsIn(worksCount(character.id))}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}
