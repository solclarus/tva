import { useMemo } from "react";

import type { Character } from "@/data/characters";
import type { EarthId } from "@/data/works";
import { MAPPED, peopleOf, worksCount } from "@/lib/characters";
import { useFolded } from "@/lib/folded";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

import { FOLD_AREA, FoldButton, useFoldClicks } from "./fold";
import { ICON } from "./icons";
import { EarthTag, GROUP_TAG } from "./medium-badge";
import { PhoneHeader } from "./phone-header";
import { Portrait } from "./portrait";

// Every Earth's people, the most crowded Earth first, each its lead first
// (as on the diagram): a face large, the name and how many works they're
// in under it. Picking one opens their card. Once anything is watched,
// those not met yet are dim, as on the diagram.
// The characters as tiles (faces in a grid), or as a list (a row each:
// face, name and how many works they're in), Earth by Earth.
export function CharacterTiles({
  currentId,
  onPick,
  rows = false,
}: {
  currentId: string | null;
  onPick: (id: string) => void;
  rows?: boolean;
}) {
  const { t, earthLabel, locale } = useI18n();
  const folded = useFolded();
  const foldArea = useFoldClicks<HTMLDivElement>(folded.toggle);
  const earths = useMemo(() => {
    const counts = new Map<EarthId, number>();
    for (const c of MAPPED) counts.set(c.earth, (counts.get(c.earth) ?? 0) + 1);
    return [...counts.keys()]
      .sort((a, b) => (a === "616" ? -1 : b === "616" ? 1 : counts.get(b)! - counts.get(a)!))
      .map((earth) => ({ earth, people: peopleOf(earth) }));
  }, []);
  const name = (c: Character) => (locale === "ja" ? c.nameJa : c.name);

  return (
    <main
      aria-label={t.displayCharacters}
      className="h-dvh overflow-y-auto overscroll-contain hud-ground px-4 pt-6 pb-28 sm:px-6 lg:pt-20 lg:pr-28 lg:pb-10 xl:pt-[calc(var(--top)+2rem)] xl:pr-6"
    >
      <PhoneHeader
        icon={ICON.characters}
        screen={t.displayCharacters}
        className="-top-6 -mx-4 -mt-6 mb-4 sm:-mx-6"
      />
      {/* Earth-616 takes a row of its own; the smaller Earths share rows,
          each as wide as its people need (a tile and its gap apiece). */}
      {/* Earths close together, an open one's room after its people: a
          folded one is its heading alone. */}
      <div ref={foldArea} className="mx-auto flex max-w-6xl flex-wrap gap-x-block gap-y-3">
        {earths.map(({ earth, people }) => (
          <section
            key={earth}
            data-fold={`characters:${earth}`}
            aria-label={earthLabel(earth)}
            // As wide as the row and the fold area's reach past it either side.
            className={cn("max-w-[calc(100%+1rem)]", FOLD_AREA)}
            style={
              earth === "616" || rows
                ? { flexBasis: "calc(100% + 1rem)" }
                : { flexGrow: people.length, flexBasis: `${people.length * 6.25}rem` }
            }
          >
            <h2 className="mb-head text-sm">
              {/* The description goes on one line: an Earth is at least as
                  wide as it, so one that would need two drops to the next
                  row instead. */}
              <FoldButton
                open={!folded.isFolded(`characters:${earth}`)}
                onToggle={() => folded.toggle(`characters:${earth}`)}
                below={t.earthHome[earth]}
              >
                <EarthTag earth={earth} className={GROUP_TAG} />
                <span className="ml-auto shrink-0 font-mono text-muted-foreground tabular-nums">
                  {people.length}
                </span>
              </FoldButton>
            </h2>
            {!folded.isFolded(`characters:${earth}`) && (
              <ul
                className={
                  rows
                    ? "grid grid-cols-1 gap-1 pb-section md:grid-cols-2 2xl:grid-cols-3"
                    : // Every tile one width, whatever room its Earth has.
                      "grid grid-cols-[repeat(auto-fill,6rem)] gap-3 pb-section"
                }
              >
                {people.map((character) => {
                  return (
                    <li key={character.id}>
                      <button
                        type="button"
                        onClick={() => onPick(character.id)}
                        aria-pressed={character.id === currentId}
                        className={cn(
                          "group flex w-full rounded-item transition-colors hover:bg-tint/8 focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none aria-pressed:bg-marquee/10 aria-pressed:ring-1 aria-pressed:ring-marquee/50",
                          rows
                            ? "items-center gap-3 bg-tint/4 p-2 text-left"
                            : "flex-col items-center gap-2 p-2 text-center",
                        )}
                      >
                        <Portrait
                          character={character}
                          className={cn(
                            rows ? "size-10 border-2" : "size-16 border-2",
                            character.id === currentId ? "border-marquee" : "border-card",
                          )}
                        />
                        <span
                          className={cn(
                            "line-clamp-2 font-medium",
                            // Two lines' room on a tile, so every tile is one height.
                            rows ? "min-w-0 flex-1 text-xs/snug" : "min-h-[2lh] text-xs/snug",
                          )}
                        >
                          {name(character)}
                        </span>
                        <span className="font-mono text-xs text-muted-foreground tabular-nums">
                          {t.appearsIn(worksCount(character.id))}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        ))}
      </div>
    </main>
  );
}
