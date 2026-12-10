import { Check } from "lucide-react";

import { EARTH_META, earthsOf, FRANCHISE_META, mediumOf, type WorkNode } from "@/data/works";
import { useI18n } from "@/lib/i18n";
import { useNodeArt } from "@/lib/node-art";
import { runtimeOf } from "@/lib/runtime";
import { cn } from "@/lib/utils";
import { useWatched } from "@/lib/watched";

import { Logo } from "./logo";
import { MEDIUM_META } from "./medium-badge";
import { Poster } from "./poster";
import { WatchedMark } from "./watched-mark";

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
  check?: { checked: boolean; disabled?: boolean };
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
  const { t, titleOf, franchiseLabel, earthLabel } = useI18n();
  const home = earthsOf(work)[0];
  const runtime = runtimeOf(work);
  const watched = useWatched().has(work.id);
  const MediumIcon = MEDIUM_META[mediumOf(work)].icon;
  const [art] = useNodeArt();
  return (
    <li id={id}>
      <button
        type="button"
        onClick={(event) => onSelect(work.id, event)}
        aria-pressed={check ? check.checked : selected}
        disabled={check?.disabled}
        className={cn(
          "flex w-full items-center gap-3 rounded-item border p-2 text-left transition-[opacity,background-color,border-color] duration-200 focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none",
          selected
            ? "border-marquee/45 bg-marquee/8 shadow-[inset_2px_0_0_var(--marquee)]"
            : "border-transparent bg-tint/5 hover:bg-tint/9",
          // In a card, a quiet row: no ground of its own, only on hover.
          brief && !selected && "gap-2.5 bg-transparent px-1.5 py-1 hover:bg-tint/7",
          // Picking: what's unpicked steps back, what's picked lights up.
          check && !check.checked && "opacity-60",
          check?.checked && "border-marquee bg-marquee/15 shadow-[inset_3px_0_0_var(--marquee)]",
          (dimmed || check?.disabled) && "opacity-35",
        )}
      >
        {check && (
          <span
            aria-hidden
            className={cn(
              "flex size-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
              check.checked
                ? "border-marquee bg-marquee text-background shadow-[0_0_10px_var(--marquee)]"
                : "border-tint/50 bg-transparent text-transparent",
            )}
          >
            <Check className="size-3.5" strokeWidth={3} />
          </span>
        )}
        <span
          className={cn(
            "relative block shrink-0 overflow-hidden rounded-thumb bg-muted",
            brief
              ? art === "logo"
                ? "h-8 w-14"
                : "h-12 w-8"
              : art === "logo"
                ? "h-12 w-20"
                : "h-18 w-12",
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
            className={cn(
              "block truncate font-medium",
              brief ? "text-[0.8125rem]/snug" : "text-sm/snug",
            )}
          >
            {titleOf(work)}
            {watched && <span className="sr-only">{t.watchedSuffix}</span>}
          </span>
          {/* Kind, franchise, phase, year, running time. On
              phones just the kind's icon, the year and the running time, dotted apart; the
              kind and franchise names stay for screen readers, and the rest
              waits for wider screens. */}
          <span className="mt-1 flex items-center gap-x-1.5 overflow-hidden text-xs whitespace-nowrap text-muted-foreground">
            {note && (
              <span className="rounded-full border border-tint/15 px-1.5 text-[0.6875rem]/4">
                {note}
              </span>
            )}
            <span className="flex items-center gap-1.5" title={franchiseLabel(work.franchise)}>
              <MediumIcon className="size-3.5 shrink-0" aria-hidden />
              <span className={cn("sr-only", !brief && "sm:not-sr-only")}>
                {t[MEDIUM_META[mediumOf(work)].label]}
              </span>
              <span
                aria-hidden
                className={cn(
                  "size-1.5 shrink-0 rounded-full",
                  brief
                    ? `block ${EARTH_META[home].colorClass}`
                    : `hidden sm:block ${FRANCHISE_META[work.franchise].colorClass}`,
                )}
              />
              <span className={cn("sr-only", !brief && "sm:not-sr-only")}>
                {franchiseLabel(work.franchise)}
              </span>
              {brief && <span>{earthLabel(home)}</span>}
            </span>
            {work.phase !== undefined && !brief && (
              <span className="hidden sm:inline">· {t.phase(work.phase)}</span>
            )}
            <span className="tabular-nums">· {work.releaseDate.slice(0, 4)}</span>
            {runtime && !brief && (
              <span className="tabular-nums">· {t.duration(runtime.minutes)}</span>
            )}
          </span>
        </span>
        {/* Watched: a check at the row's end, clear of the poster. */}
        {watched && <WatchedMark className="size-4" />}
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
}: {
  work: WorkNode;
  selected?: boolean;
  dimmed?: boolean;
  check?: { checked: boolean; disabled?: boolean };
  onSelect: (id: string, event: React.MouseEvent) => void;
  id?: string;
}) {
  const { t, titleOf } = useI18n();
  const watched = useWatched().has(work.id);
  const [art] = useNodeArt();
  return (
    <li id={id}>
      <button
        type="button"
        onClick={(event) => onSelect(work.id, event)}
        aria-pressed={check ? check.checked : selected}
        disabled={check?.disabled}
        title={titleOf(work)}
        className={cn(
          "group flex w-full flex-col gap-1.5 rounded-item p-1 text-left transition-[opacity,background-color] duration-200 hover:bg-tint/8 focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none",
          selected && "bg-marquee/10 ring-1 ring-marquee/50",
          // Picking: what's unpicked steps back, what's picked lights up.
          check && !check.checked && "opacity-55",
          check?.checked &&
            "bg-marquee/15 ring-2 ring-marquee shadow-[0_0_16px_-4px_var(--marquee)]",
          (dimmed || check?.disabled) && "opacity-35",
        )}
      >
        <span
          className={cn(
            "relative block w-full overflow-hidden rounded-thumb bg-muted ring-1 ring-tint/10",
            art === "logo" ? "aspect-5/3" : "aspect-2/3",
          )}
        >
          {art === "logo" ? (
            <Logo key={work.id} work={work} />
          ) : (
            <Poster key={work.id} work={work} />
          )}
          {check && (
            <span
              aria-hidden
              className={cn(
                "absolute top-2 left-2 flex size-7 items-center justify-center rounded-full border-2 transition-colors",
                check.checked
                  ? "border-marquee bg-marquee text-background shadow-[0_0_10px_var(--marquee)]"
                  : "border-white/80 bg-black/50 text-transparent",
              )}
            >
              <Check className="size-4" strokeWidth={3} />
            </span>
          )}
        </span>
        {/* Two lines' room whatever the title, cropped past it, so every
            tile in a row is one height. */}
        <span className="line-clamp-2 min-h-[2lh] px-0.5 text-xs/snug font-medium">
          {titleOf(work)}
          {watched && <span className="sr-only">{t.watchedSuffix}</span>}
        </span>
        {/* Watched: a status beside the year, clear of the picture. */}
        <span className="flex items-center gap-1 px-0.5 font-mono text-[0.625rem] text-muted-foreground tabular-nums">
          {watched && <WatchedMark className="size-3" />}
          {work.releaseDate.slice(0, 4)}
        </span>
      </button>
    </li>
  );
}
