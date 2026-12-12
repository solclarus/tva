import { earthsOf, mediumOf, type WorkNode, releaseYear } from "@/data/works";
import { useI18n } from "@/lib/i18n";
import { useNodeArt } from "@/lib/node-art";
import { runtimeOf } from "@/lib/runtime";
import { cn } from "@/lib/utils";
import { useWatched } from "@/lib/watched";

import { WatchedStatus } from "./card-buttons";
import { Logo } from "./logo";
import { EarthTag, FranchiseTag, MediumChip } from "./medium-badge";
import { Poster } from "./poster";
import { UNWATCHED_CLASS, useUnwatched, WatchedMark } from "./watched-mark";

// One work as a card-like row: poster, title, then kind, franchise, phase,
// year and running time. Shared by
// the list view and the watch lists.
// `check` turns the row into a checkbox, for picking several at once.
export function WorkRow({
  work,
  selected = false,
  dimmed = false,
  check,
  onSelect,
  id,
  note,
  brief = false,
}: {
  work: WorkNode;
  selected?: boolean;
  dimmed?: boolean;
  // `changed`: flipped in a draft not yet saved.
  check?: { checked: boolean; changed?: boolean; disabled?: boolean };
  // The click comes along, for shift-click ranges.
  onSelect: (id: string, event: React.MouseEvent) => void;
  id?: string;
  // A word on how the work belongs in the list, such as a cameo.
  note?: string;
  // In a card's list, whose card says the rest: the kind as its icon, the
  // Earth it's set on named in its color, and the year; the kind's and
  // franchise's names read out only.
  brief?: boolean;
}) {
  const { t, titleOf, franchiseLabel } = useI18n();
  const home = earthsOf(work)[0];
  const runtime = runtimeOf(work);
  const watched = useWatched().has(work.id);
  const [art] = useNodeArt();
  return (
    <li id={id}>
      <button
        type="button"
        onClick={(event) => onSelect(work.id, event)}
        aria-pressed={check ? check.checked : selected}
        // Faded on purpose, out of the picked work's line (see the e2e axe check).
        data-dimmed={dimmed || undefined}
        disabled={check?.disabled}
        className={cn(
          "flex w-full items-center gap-3 rounded-item border p-2 text-left transition-[opacity,background-color,border-color] duration-200 focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none",
          selected
            ? "border-marquee/45 bg-marquee/8"
            : "border-transparent bg-tint/5 hover:bg-tint/9",
          // In a card, a quiet row: no ground of its own, only on hover.
          brief && !selected && "gap-3 bg-transparent px-2 py-1 hover:bg-tint/7",
          check?.changed && "outline-2 outline-offset-1 outline-marquee/70 outline-dashed",
          (dimmed || check?.disabled) && "opacity-35",
        )}
      >
        <span
          className={cn(
            "relative block shrink-0 overflow-hidden rounded-thumb bg-muted",
            brief
              ? art === "logo"
                ? "h-8 w-14"
                : "h-12 w-8"
              : art === "logo"
                ? "h-10 w-16"
                : "h-15 w-10",
          )}
        >
          {art === "logo" ? (
            <Logo key={work.id} work={work} />
          ) : (
            <Poster key={work.id} work={work} compact />
          )}
        </span>
        {/* Every row one height, as tall as its picture: the title and the
            line under it on one line each, cropped when long (the full
            title on hover). */}
        <span className="min-w-0 flex-1" title={titleOf(work)}>
          <span
            className={cn("block truncate font-medium", brief ? "text-xs/snug" : "text-xs/snug")}
          >
            {titleOf(work)}
            {watched && <span className="sr-only">{t.watchedSuffix}</span>}
          </span>
          {/* Kind (its chip), franchise, phase, year, running time. On
              phones just the kind, the year and the running time, dotted
              apart; the franchise's name stays for screen readers, and the
              rest waits for wider screens. */}
          <span className="mt-1 flex items-center gap-x-1 overflow-hidden text-xs whitespace-nowrap text-muted-foreground">
            {note && (
              <span className="rounded-full border border-tint/15 px-2 text-xs/4">{note}</span>
            )}
            <MediumChip medium={mediumOf(work)} small />
            {brief ? (
              <EarthTag earth={home} small />
            ) : (
              <>
                {/* On a phone only its name, for screen readers. */}
                <span className="sr-only">{franchiseLabel(work.franchise)}</span>
                <FranchiseTag franchise={work.franchise} small className="hidden sm:inline-flex" />
              </>
            )}
            {work.phase !== undefined && !brief && (
              <span className="hidden sm:inline">· {t.phase(work.phase)}</span>
            )}
            <span className="tabular-nums">· {releaseYear(work)}</span>
            {runtime && !brief && (
              <span className="tabular-nums">· {t.duration(runtime.minutes)}</span>
            )}
          </span>
        </span>
        {/* Watched: its mark at the row's end; while marking several, the
            same place holds the switch, an empty dashed circle or the
            check. */}
        {check ? (
          <WatchedStatus watched={check.checked} className="size-4" />
        ) : (
          watched && <WatchedMark />
        )}
      </button>
    </li>
  );
}

// One work as a tile: its poster (or title logo) large, the title under it,
// the eye in the corner once watched. The list's tiles layout; picking and
// checking work as on a row.
export function WorkTile({
  work,
  selected = false,
  dimmed = false,
  check,
  onSelect,
  id,
  badge,
  poster = false,
}: {
  work: WorkNode;
  selected?: boolean;
  dimmed?: boolean;
  // `changed`: flipped in a draft not yet saved.
  check?: { checked: boolean; changed?: boolean; disabled?: boolean };
  onSelect: (id: string, event: React.MouseEvent) => void;
  id?: string;
  // Over the foot of its picture, such as when it comes out.
  badge?: string;
  // Always its poster, whatever the view draws, and never dimmed as not yet
  // watched: home's rows, which are what's next and what's coming.
  poster?: boolean;
}) {
  const { t, titleOf } = useI18n();
  const watched = useWatched().has(work.id);
  const unwatched = useUnwatched(work.id) && !poster;
  const [chosenArt] = useNodeArt();
  const art = poster ? "poster" : chosenArt;
  return (
    <li id={id} className="min-w-0">
      <button
        type="button"
        onClick={(event) => onSelect(work.id, event)}
        aria-pressed={check ? check.checked : selected}
        // Faded on purpose, out of the picked work's line (see the e2e axe check).
        data-dimmed={dimmed || undefined}
        disabled={check?.disabled}
        title={titleOf(work)}
        className={cn(
          "group flex w-full flex-col gap-1 rounded-item p-1 text-left transition-[opacity,background-color] duration-200 hover:bg-tint/8 focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none",
          selected && "bg-marquee/10 ring-1 ring-marquee/50",
          check?.changed && "outline-2 outline-offset-2 outline-marquee/70 outline-dashed",
          (dimmed || check?.disabled) && "opacity-35",
        )}
      >
        <span
          className={cn(
            "relative block w-full overflow-hidden rounded-thumb bg-muted ring-1 ring-tint/10",
            unwatched && UNWATCHED_CLASS,
            art === "logo" ? "aspect-5/3" : "aspect-2/3",
          )}
        >
          {art === "logo" ? (
            <Logo key={work.id} work={work} />
          ) : (
            <Poster key={work.id} work={work} />
          )}
          {badge && (
            <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/90 to-transparent px-1 pt-3 pb-0.5 text-center font-mono text-xs whitespace-nowrap text-marquee tabular-nums">
              {badge}
            </span>
          )}
        </span>
        {/* Two lines' room whatever the title, cropped past it, so every
            tile in a row is one height. */}
        <span className="line-clamp-2 min-h-[2lh] px-0.5 text-xs/snug font-medium">
          {titleOf(work)}
          {watched && <span className="sr-only">{t.watchedSuffix}</span>}
        </span>
        {/* The year, and while marking several, across from it, the switch.
            A line's height either way, so marking moves nothing. */}
        <span className="flex h-4 items-center justify-between gap-1 px-0.5 font-mono text-xs text-muted-foreground tabular-nums">
          {releaseYear(work)}
          {check && <WatchedStatus watched={check.checked} className="size-3" />}
        </span>
      </button>
    </li>
  );
}
