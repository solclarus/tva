import { ListOrdered, ListVideo, Users } from "lucide-react";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";

import { EPISODES } from "@/data/episodes";
import { FRANCHISE_META, posterUrl, releaseYear, type WorkNode } from "@/data/works";
import { charactersIn } from "@/lib/characters";
import { useI18n } from "@/lib/i18n";
import { runtimeOf } from "@/lib/runtime";
import { cn } from "@/lib/utils";

import { toneOf } from "./icon-tones";
import { FranchiseTag } from "./medium-badge";
import type { WorkPanel } from "./use-card";

// What a work's card is built from, shared with what shows a work the way
// its card does (home's next work).

// A work's own light behind its card: its poster, blurred and dim.
export function PosterWash({ work }: { work: WorkNode }) {
  return (
    <AnimatePresence initial={false}>
      <m.div
        key={work.id}
        className="absolute inset-0"
        initial={{ opacity: 0, scale: 1.08 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
      >
        {work.poster ? (
          <img
            src={posterUrl(work, "w154")}
            alt=""
            className="absolute inset-0 size-full scale-150 object-cover opacity-35 blur-3xl in-[.light]:opacity-20"
          />
        ) : (
          <div
            className={cn(
              "absolute inset-0 opacity-30 blur-3xl",
              FRANCHISE_META[work.franchise].colorClass,
            )}
          />
        )}
        <div className="absolute inset-0 bg-linear-to-b from-card/10 via-card/60 to-card/95" />
      </m.div>
    </AnimatePresence>
  );
}

// A fold-out's tab: quiet text with its count in a small badge, lit only
// while open.
export const TAB =
  "group inline-flex h-7 items-center gap-2 rounded-item px-2 text-xs whitespace-nowrap text-muted-foreground transition-colors hover:bg-tint/8 hover:text-foreground focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none aria-expanded:bg-tint/10 aria-expanded:text-foreground";
export const TAB_COUNT =
  "rounded-item bg-tint/10 px-1 font-mono text-xs/4 tabular-nums text-foreground/80";

// What a work is, in a line: its franchise's tag, the MCU phase, the year
// and the running time.
export function WorkMeta({ work, className }: { work: WorkNode; className?: string }) {
  const { t } = useI18n();
  const runtime = runtimeOf(work);
  return (
    <span
      className={cn(
        "flex items-center gap-x-1 overflow-hidden text-xs whitespace-nowrap text-muted-foreground",
        className,
      )}
    >
      <FranchiseTag franchise={work.franchise} small />
      {work.phase !== undefined && <span>{t.phase(work.phase)}</span>}
      <span className="tabular-nums">· {releaseYear(work)}</span>
      {runtime && <span className="tabular-nums">· {t.duration(runtime.minutes)}</span>}
    </span>
  );
}

// The tabs along a work card's foot: what to watch first, who's in it and,
// for a series, its episodes, each with its count; each folds its list out.
export function WorkTabs({
  work,
  before,
  panel,
  onTogglePanel,
  labeled = false,
}: {
  work: WorkNode;
  before: number;
  panel: WorkPanel | null;
  onTogglePanel: (panel: WorkPanel) => void;
  labeled?: boolean;
}) {
  const { t, titleOf } = useI18n();
  const open = panel === "before";
  const castCount = charactersIn(work.id).length;
  const episodeCount = EPISODES[work.id]?.length ?? 0;
  return (
    <span className="flex min-w-0 items-center gap-2">
      {before > 0 ? (
        <button
          type="button"
          onClick={() => onTogglePanel("before")}
          aria-expanded={open}
          // The name starts with what the button shows, for voice control.
          aria-label={`${labeled ? `${t.tabWatchFirst} ${before}: ` : ""}${open ? t.hideWatchFirst : t.showDetails(titleOf(work))}: ${t.watchFirstCount(before)}`}
          title={`${t.watchFirst} · ${t.watchFirstCount(before)}`}
          className={TAB}
        >
          <ListOrdered className="size-4" style={toneOf(ListOrdered)} aria-hidden />
          {/* One run of text, "Watch first 21", as its name begins. */}
          {/* "Watch first 5" as one run of text, as its name begins. */}
          {labeled && <span className="max-sm:sr-only">{`${t.tabWatchFirst} `}</span>}
          <span className={TAB_COUNT}>{before}</span>
        </button>
      ) : (
        <span className="inline-flex h-7 items-center gap-2 px-2 text-xs text-muted-foreground">
          <ListOrdered className="size-4" aria-hidden />
          {t.startHere}
        </span>
      )}
      {castCount > 0 && (
        <button
          type="button"
          onClick={() => onTogglePanel("cast")}
          aria-expanded={panel === "cast"}
          aria-label={`${labeled ? `${t.tabCast} ${castCount}: ` : ""}${panel === "cast" ? t.hideCast : t.showCast(titleOf(work))}: ${castCount}`}
          title={`${t.characters} · ${castCount}`}
          className={TAB}
        >
          <Users className="size-4" style={toneOf(Users)} aria-hidden />
          {/* One run of text, "Watch first 21", as its name begins. */}
          {labeled && <span className="max-sm:sr-only">{`${t.tabCast} `}</span>}
          <span className={TAB_COUNT}>{castCount}</span>
        </button>
      )}
      {episodeCount > 0 && (
        <button
          type="button"
          onClick={() => onTogglePanel("episodes")}
          aria-expanded={panel === "episodes"}
          aria-label={`${labeled ? `${t.tabEpisodes} ${episodeCount}: ` : ""}${panel === "episodes" ? t.hideEpisodes : t.showEpisodes(titleOf(work))}: ${episodeCount}`}
          title={`${t.tabEpisodes} · ${episodeCount}`}
          className={TAB}
        >
          <ListVideo className="size-4" style={toneOf(ListVideo)} aria-hidden />
          {labeled && <span className="max-sm:sr-only">{`${t.tabEpisodes} `}</span>}
          <span className={TAB_COUNT}>{episodeCount}</span>
        </button>
      )}
    </span>
  );
}

// The brief card (a work's card folded to as tall as its poster), and home's
// next work, which shows a work as it does.
export const BRIEF_POSTER =
  "h-28 w-[4.7rem] shrink-0 overflow-hidden rounded-thumb bg-muted shadow-lg ring-1 shadow-black/50 ring-tint/15";
export const BRIEF_TITLE = "line-clamp-2 text-base/snug font-semibold";
export const BRIEF_FOOT = "mt-auto flex items-center justify-between gap-2 pt-2";

// The light shade over a screen while a card stands over it, so the card
// reads first; the screen stays where it was under it.
export function CardShade() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-30 animate-in bg-shade duration-200 fade-in"
    />
  );
}
