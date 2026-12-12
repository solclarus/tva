import { useMemo } from "react";

import type { Character } from "@/data/characters";
import type { EarthId } from "@/data/works";
import { CIRCLES, placeCharacters, standouts } from "@/lib/character-venn";
import { worksCount } from "@/lib/characters";
import { useI18n } from "@/lib/i18n";
import { useWide, useWider } from "@/lib/use-wide";
import { cn } from "@/lib/utils";

import { EarthCircles } from "./earth-circles";
import { Hint } from "./hint";
import { EarthTag } from "./medium-badge";
import { Portrait } from "./portrait";
import { useDrift } from "./use-drift";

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

export function CharacterMap({
  currentId,
  onPick,
  onDeselect,
  pickedEarth,
  onPickEarth,
  cardShown,
}: Props) {
  const { t } = useI18n();
  const drift = useDrift<HTMLUListElement>();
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

  // The map takes the whole screen, under the row of Earths on a computer.
  const room: Room = {
    left: 12,
    right: wide && !wider ? 112 : 12,
    // Below the card, or the controls and the row of Earths along the top.
    top: cardShown ? 150 : wider ? 148 : wide ? 76 : 16,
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
                className="flex w-52 shrink-0 snap-start flex-col gap-2 rounded-item hud-glass p-2 text-left focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none aria-pressed:ring-1 aria-pressed:ring-marquee/60"
              >
                <span className="flex items-center gap-2 text-xs">
                  <EarthTag earth={earth} small className="min-w-0" />
                  <span className="flex-1" />
                  <span className="shrink-0 font-mono text-xs text-muted-foreground tabular-nums">
                    {people.length}
                  </span>
                </span>
                <span aria-hidden className="flex -space-x-2">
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

      {wide && (
        // On a computer the Earths run in a row of chips across the top,
        // drifting slowly as Places' places do (still while pointed at or
        // focused, scrolled instead with reduced motion), the most crowded
        // first, the map taking the whole screen under it; one picks its
        // Earth.
        <nav
          aria-label={t.charactersEarths}
          className={cn(
            "group/strip absolute inset-x-0 z-20 overflow-hidden mask-x-from-95% mask-x-to-100% motion-reduce:overflow-x-auto",
            wider ? "top-19" : "top-4 pr-28",
          )}
        >
          {/* Twice over, so the drift runs on without a seam; the copy is
              hidden from screen readers and the keyboard. */}
          <ul
            ref={drift}
            className="flex w-max animate-[place-drift_60s_linear_infinite] gap-2 px-4 py-1 will-change-transform group-focus-within/strip:paused group-hover/strip:paused motion-reduce:animate-none"
          >
            {[false, true].flatMap((copy) =>
              earths.map(({ earth, people }) => {
                const on = earth === pickedEarth;
                return (
                  <li key={`${copy ? "copy-" : ""}${earth}`} aria-hidden={copy || undefined}>
                    <button
                      type="button"
                      tabIndex={copy ? -1 : undefined}
                      aria-pressed={on}
                      onClick={() => onPickEarth(on ? null : earth)}
                      title={t.earthHome[earth]}
                      className={cn(
                        "flex h-12 shrink-0 items-center gap-3 rounded-item border border-tint/12 bg-card/90 py-2 pr-3 pl-2 text-left transition-colors hover:bg-card focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none",
                        on && "ring-1 ring-marquee",
                      )}
                    >
                      {/* Its lead's face, the Earth's tag over what it is, and
                          how many live there. */}
                      {people[0] && (
                        <Portrait character={people[0]} className="size-8 border-2 border-card" />
                      )}
                      <span className="flex min-w-0 flex-col gap-0.5">
                        <EarthTag earth={earth} small className="self-start" />
                        {t.earthHome[earth] && (
                          <span className="max-w-48 truncate text-xs/tight text-muted-foreground">
                            {t.earthHome[earth]}
                          </span>
                        )}
                      </span>
                      <span className="rounded-item bg-tint/10 px-2 font-mono text-xs/5 text-muted-foreground tabular-nums">
                        {people.length}
                      </span>
                    </button>
                  </li>
                );
              }),
            )}
          </ul>
        </nav>
      )}
    </main>
  );
}
