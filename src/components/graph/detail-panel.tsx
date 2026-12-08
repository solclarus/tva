import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Earth,
  Library,
  ListOrdered,
  MoveRight,
  MonitorPlay,
  Shapes,
  Signpost,
  Users,
  X,
  Film,
} from "lucide-react";
import { AnimatePresence, type Variants } from "motion/react";
import * as m from "motion/react-m";

import { CHARACTER_BY_ID, type Character } from "@/data/characters";
import { CROSSINGS } from "@/data/crossings";
import { PROVIDER_INFO, PROVIDERS } from "@/data/providers";
import { ROUTES } from "@/data/routes";
import {
  EARTH_META,
  earthsOf,
  FRANCHISE_META,
  isUpcoming,
  mediumOf,
  posterUrl,
  type EarthId,
  type WorkNode,
} from "@/data/works";
import { characterWorks, charactersIn, peopleOf } from "@/lib/characters";
import { WORK_BY_ID, WORK_GRAPHS, type WorkGraph } from "@/lib/graph/relations";
import { routeWorks, watchFirst } from "@/lib/graph/watch-order";
import { useI18n } from "@/lib/i18n";
import { progressOf } from "@/lib/progress";
import { daysUntil, formatRelease } from "@/lib/release-date";
import { runtimeOf, totalRuntime } from "@/lib/runtime";
import { useWide } from "@/lib/use-wide";
import { cn } from "@/lib/utils";
import { useWatched } from "@/lib/watched";

import { BulkWatched, ICON_BUTTON, ShareProgress, ShareWork, WatchedToggle } from "./card-buttons";
import { MEDIUM_META } from "./medium-badge";
import { Portrait } from "./portrait";
import { Poster } from "./poster";
import { ProgressBreakdown, ProgressHeader, ProgressStats } from "./progress-card";
import { SideCount } from "./side-list";
import type { CardSize, CardView, WorkPanel } from "./use-card";
import { WorkRow } from "./work-row";

interface Props {
  view: CardView | null;
  // The card this one was opened from, for ‹.
  previous: CardView | null;
  graph: WorkGraph;
  onClose: () => void;
  onBack: () => void;
  onTogglePanel: (panel: WorkPanel) => void;
  onPick: (id: string) => void;
  size: CardSize;
  onResize: (step: -1 | 1) => void;
  onCharacter: (id: string) => void;
}

// Soft and a little springy, so the card floats in rather than snapping.
const FLOAT = { type: "spring", stiffness: 200, damping: 24, mass: 1 } as const;

const CONTENTS: Variants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } },
};
const ITEM: Variants = {
  hidden: { opacity: 0, y: 6 },
  shown: { opacity: 1, y: 0, transition: FLOAT },
};

export function DetailPanel({
  view,
  previous,
  graph,
  onClose,
  onBack,
  onTogglePanel,
  onPick,
  size,
  onResize,
  onCharacter,
}: Props) {
  const { t, titleOf, locale, earthLabel } = useI18n();
  const wide = useWide();
  const compact = size === "small";
  const brief = size === "medium";
  const work = view?.kind === "work" ? WORK_BY_ID.get(view.id) : undefined;
  const route = view?.kind === "route" ? ROUTES.find((r) => r.id === view.id) : undefined;
  const ja = locale === "ja";
  const watched = useWatched();
  const progress = view?.kind === "progress" ? progressOf(watched) : null;
  const character = view?.kind === "character" ? CHARACTER_BY_ID.get(view.id) : undefined;
  const earth = view?.kind === "earth" ? view.id : undefined;
  const labelOf = (card: CardView) => {
    if (card.kind === "work") return titleOf(WORK_BY_ID.get(card.id)!);
    if (card.kind === "earth") return t.earthHome[card.id] ?? earthLabel(card.id);
    if (card.kind === "progress") return t.progress;
    if (card.kind === "character") {
      const { name, nameJa } = CHARACTER_BY_ID.get(card.id)!;
      return ja ? nameJa : name;
    }
    const { title, titleJa } = ROUTES.find((r) => r.id === card.id)!;
    return ja ? titleJa : title;
  };

  // What the card lists, in watch order: a work's prerequisites (when
  // folded out), a route's works, or a character's, cameos marked.
  const steps = work ? watchFirst(work.id, graph) : [];
  const items: CardItem[] | null = route
    ? routeWorks(route, WORK_GRAPHS.all).map((w) => ({ work: w }))
    : character
      ? characterWorks(character.id).map(({ work: w, appearance }) => ({
          work: w,
          note: appearance === "cameo" ? t.cameo : undefined,
        }))
      : view?.kind === "work" && view.panel === "before"
        ? steps
        : null;
  // Who's in a work (folded out), or everyone on an Earth.
  const cast = earth
    ? peopleOf(earth).map((c) => ({ character: c, appearance: "main" as const }))
    : work && view?.kind === "work" && view.panel === "cast"
      ? charactersIn(work.id)
      : null;
  const cardKey = view ? (view.kind === "progress" ? view.kind : `${view.kind}:${view.id}`) : "";

  // Along the card's top right: share (progress), a step smaller or larger,
  // and ✕ (the titles keep clear of all three). Folded to a bar, a work's
  // watched toggle comes up beside them.
  const controls = view && (
    <m.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3, delay: 0.15 }}
      className="flex shrink-0 items-center gap-0.5"
    >
      {compact && work && (
        <span className="mr-1.5">
          <WatchedToggle work={work} />
        </span>
      )}
      {progress && !compact && <ShareProgress progress={progress} />}
      {work && !compact && <ShareWork work={work} before={steps.length} />}
      <button
        type="button"
        onClick={() => onResize(-1)}
        disabled={compact}
        className={cn(ICON_BUTTON, "disabled:opacity-30")}
        aria-label={t.collapseCard}
        title={t.collapseCard}
      >
        <ChevronUp className="size-4" />
      </button>
      <button
        type="button"
        onClick={() => onResize(1)}
        disabled={size === "large"}
        className={cn(ICON_BUTTON, "disabled:opacity-30")}
        aria-label={t.expandCard}
        title={t.expandCard}
      >
        <ChevronDown className="size-4" />
      </button>
      <button
        type="button"
        onClick={onClose}
        className={ICON_BUTTON}
        aria-label={t.clearSelection}
        title={t.close}
      >
        <X className="size-4" />
      </button>
    </m.div>
  );

  return (
    // On wide screens the card is a sidebar on the left, beside the map,
    // stopping above the command bar; narrower, it floats across the top.
    <div
      data-slot="detail-card"
      className="pointer-events-none fixed inset-x-0 top-4 z-30 px-4 sm:top-6 lg:top-4 lg:right-auto lg:left-4 lg:w-(--side-width) lg:px-0 lg:pr-0 xl:top-20"
    >
      {/* The card floats in and out once; moving to another work or route
            only replays its contents, so it stays in place. */}
      <AnimatePresence>
        {view && (work || route || character || earth || progress) && (
          <m.div
            key="detail-panel"
            initial={wide ? { x: -24, opacity: 0 } : { y: -16, scale: 0.96 }}
            animate={wide ? { x: 0, opacity: 1 } : { y: 0, scale: 1 }}
            exit={{
              opacity: 0,
              ...(wide ? { x: -16 } : { y: -10, scale: 0.97 }),
              transition: { duration: 0.18, ease: "easeIn" },
            }}
            transition={FLOAT}
            data-compact={compact || undefined}
            className="pointer-events-auto relative flex max-h-[calc(100dvh-8.5rem)] flex-col px-4 py-3 data-compact:py-2 sm:max-h-[calc(100dvh-10rem)] lg:max-h-[calc(100dvh-2rem)] lg:px-5 lg:py-4 xl:max-h-[calc(100dvh-6rem)]"
          >
            <m.div
              aria-hidden
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.4, ease: "easeOut" }}
              className="pointer-events-none absolute inset-0 overflow-hidden rounded-surface hud-glass"
            >
              {work && <PosterWash work={work} />}
            </m.div>

            {compact ? (
              // Folded: a line saying what's selected; tapping it unfolds.
              <div className="relative flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onResize(1)}
                  data-slot="detail-title"
                  className="min-w-0 flex-1 truncate rounded-full py-1 text-left text-sm font-semibold focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none"
                >
                  {labelOf(view)}
                </button>
                {controls}
              </div>
            ) : (
              // Everything in the card, scrolling as one only when even a
              // shortened list can't fit (a short screen); otherwise just
              // the list scrolls.
              <div className="relative -mx-4 -my-3 flex min-h-0 flex-col overflow-y-auto overscroll-contain px-4 py-3 lg:-mx-5 lg:-my-4 lg:px-5 lg:py-4">
                {/* On a computer the card is as narrow as the side lists, so its
                    buttons take a row of their own above, leaving the title
                    the whole width; wider, they sit in its corner. */}
                <div className="relative flex shrink-0 items-start gap-3 lg:flex-col-reverse lg:items-stretch lg:gap-1">
                  <div className="min-w-0 flex-1">
                    {previous && (
                      <button
                        type="button"
                        onClick={onBack}
                        aria-label={t.backTo(labelOf(previous))}
                        className="mb-1.5 -ml-1.5 flex max-w-[calc(100%-4rem)] items-center gap-0.5 rounded-full py-0.5 pr-2 pl-1 text-xs text-muted-foreground transition-colors hover:bg-tint/10 hover:text-foreground"
                      >
                        <ChevronLeft className="size-3.5 shrink-0" aria-hidden />
                        <span className="truncate">{labelOf(previous)}</span>
                      </button>
                    )}
                    {work && view.kind === "work" && brief && (
                      <WorkBrief
                        key={work.id}
                        work={work}
                        before={steps.length}
                        panel={view.panel}
                        onTogglePanel={onTogglePanel}
                      />
                    )}
                    {work && view.kind === "work" && !brief && (
                      <WorkHeader
                        key={work.id}
                        work={work}
                        before={steps.length}
                        panel={view.panel}
                        onTogglePanel={onTogglePanel}
                      />
                    )}
                    {route && <RouteHeader key={route.id} route={route} />}
                    {earth && <EarthHeader key={earth} earth={earth} count={cast?.length ?? 0} />}
                    {character && (
                      <CharacterHeader
                        key={character.id}
                        character={character}
                        count={items?.length ?? 0}
                      />
                    )}
                    {progress && <ProgressHeader />}
                  </div>
                  <div className="absolute top-0 right-0 z-20 lg:static lg:self-end">
                    {controls}
                  </div>
                </div>

                {progress && !brief && (
                  <div className="relative -mx-2 min-h-0 overflow-y-auto overscroll-contain pb-1 lg:flex-1">
                    <ProgressStats progress={progress} />
                    <ProgressBreakdown progress={progress} />
                  </div>
                )}

                <AnimatePresence initial={false}>
                  {!progress &&
                    !brief &&
                    ((items && items.length > 0) || (cast && cast.length > 0)) && (
                      <m.div
                        // Switching tabs replays the fold.
                        key={`${cardKey}:${cast ? "cast" : "list"}`}
                        // A list of a few keeps at least 10rem as the card
                        // shortens, so it never folds to nothing; closing takes
                        // that floor down with it, at once.
                        initial={{ height: 0, minHeight: 0, opacity: 0 }}
                        animate={{
                          height: "auto",
                          minHeight: (cast ?? items ?? []).length > 2 ? 160 : 0,
                          opacity: 1,
                        }}
                        exit={{
                          height: 0,
                          minHeight: 0,
                          opacity: 0,
                          transition: { duration: 0.2, ease: "easeIn" },
                        }}
                        transition={{ ...FLOAT, opacity: { duration: 0.2 } }}
                        className="relative -mx-2 flex flex-col overflow-hidden"
                      >
                        {cast ? (
                          <CastList
                            cast={cast}
                            label={work ? t.charactersIn(titleOf(work)) : labelOf(view)}
                            onPick={onCharacter}
                          />
                        ) : (
                          <CardList
                            items={items!}
                            label={work ? t.watchBefore(titleOf(work)) : labelOf(view)}
                            showTotal={!!work || !!character}
                            onPick={onPick}
                          />
                        )}
                      </m.div>
                    )}
                </AnimatePresence>
              </div>
            )}
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function PosterWash({ work }: { work: WorkNode }) {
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
            className="absolute inset-0 size-full scale-150 object-cover opacity-70 blur-3xl saturate-150"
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

function WorkHeader({
  work,
  before,
  panel,
  onTogglePanel,
}: {
  work: WorkNode;
  before: number;
  panel: WorkPanel | null;
  onTogglePanel: (panel: WorkPanel) => void;
}) {
  const { t, titleOf, franchiseLabel, earthLabel, locale } = useI18n();
  const runtime = runtimeOf(work);
  const upcoming = isUpcoming(work);
  const days = daysUntil(work);
  const MediumIcon = MEDIUM_META[mediumOf(work)].icon;
  return (
    <m.div
      variants={CONTENTS}
      initial="hidden"
      animate="shown"
      className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 sm:gap-x-5"
    >
      <span className="relative z-10 row-span-1 block h-24 w-16 shrink-0 overflow-hidden rounded-thumb bg-muted shadow-lg ring-1 shadow-black/50 ring-tint/15 sm:row-span-2 sm:h-40 sm:w-[6.7rem] lg:row-span-1 lg:h-32 lg:w-[5.35rem]">
        <Poster key={work.id} work={work} loading="eager" />
      </span>
      <span className="flex min-w-0 flex-col gap-2 self-center sm:self-start sm:pt-1">
        <m.span variants={ITEM} className="block">
          <span
            data-slot="detail-title"
            className="block pr-24 text-base/snug font-semibold text-balance sm:text-xl/snug lg:pr-0 lg:text-lg/snug"
          >
            {titleOf(work)}
          </span>
          {locale === "ja" && work.titleJa !== work.title && (
            <span className="mt-0.5 block truncate text-xs text-muted-foreground">
              {work.title}
            </span>
          )}
        </m.span>
      </span>
      <m.dl
        variants={ITEM}
        className={cn(
          "col-span-2 grid grid-cols-2 gap-x-5 gap-y-3.5 rounded-item bg-tint/4 px-3.5 py-3 sm:col-span-1 sm:col-start-2 sm:grid-cols-3 sm:gap-x-8 sm:gap-y-4 sm:bg-transparent sm:p-0 sm:pt-1 lg:col-span-2 lg:col-start-1 lg:grid lg:grid-cols-2 lg:gap-x-5 lg:gap-y-3.5 lg:bg-tint/4 lg:px-3.5 lg:py-3",
        )}
      >
        <Fact icon={Shapes} label={t.factMedium}>
          <MediumIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          {t[MEDIUM_META[mediumOf(work)].label]}
        </Fact>
        <Fact icon={Library} label={t.franchise}>
          <span
            className={`size-2 shrink-0 rounded-full ${FRANCHISE_META[work.franchise].colorClass}`}
          />
          <span className="truncate">
            {franchiseLabel(work.franchise)}
            {/* An MCU work's phase goes with its franchise, keeping the facts
                to pairs: type and franchise, Earth and release, running
                time and streaming. */}
            {work.phase !== undefined && (
              <span className="text-muted-foreground"> · {t.phase(work.phase)}</span>
            )}
          </span>
        </Fact>
        <Fact icon={Earth} label={t.earth}>
          <span className="flex flex-wrap gap-x-2 gap-y-0.5">
            {earthsOf(work).map((earth) => (
              <span key={earth} className="flex items-center gap-1">
                <span className={`size-2 rounded-full ${EARTH_META[earth].colorClass}`} />
                {earthLabel(earth)}
              </span>
            ))}
          </span>
        </Fact>
        <Fact icon={CalendarDays} label={upcoming ? t.factComing : t.factReleased}>
          <span className={cn("flex flex-col tabular-nums", upcoming && "text-marquee")}>
            {formatRelease(work, locale)}
            {days !== null && days >= 0 && (
              <span className="text-xs whitespace-nowrap">
                {days === 0 ? t.outToday : t.inDays(days)}
              </span>
            )}
          </span>
        </Fact>
        {runtime && (
          <Fact icon={Clock} label={t.factRuntime}>
            <span className="tabular-nums">
              {runtime.episodes && `${t.episodes(runtime.episodes)} · `}
              {t.duration(runtime.minutes)}
            </span>
          </Fact>
        )}
        <Streaming work={work} />
      </m.dl>
      <m.div
        variants={ITEM}
        className="col-span-2 flex items-center justify-between gap-3 border-t border-tint/10 pt-3"
      >
        <WorkTabs work={work} before={before} panel={panel} onTogglePanel={onTogglePanel} labeled />
        <WatchedToggle work={work} labeled />
      </m.div>
    </m.div>
  );
}

// The full card names each fold-out beside its count; beside a poster
// there's room for the counts alone.
function WorkTabs({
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
          <ListOrdered className="size-4 text-marquee" aria-hidden />
          {/* One run of text, "Watch first 21", as its name begins. */}
          <span>
            {labeled && `${t.tabWatchFirst} `}
            <span className="tabular-nums">{before}</span>
          </span>
          <ChevronDown
            className={cn(
              "size-4 text-muted-foreground transition-transform duration-300",
              open && "rotate-180",
              // A phone's card, and a computer's as narrow as the side
              // lists, fit the named tabs and the eye only without it.
              labeled && "max-sm:hidden lg:hidden",
            )}
            aria-hidden
          />
        </button>
      ) : (
        <span className="inline-flex h-8 items-center gap-1.5 text-xs text-muted-foreground">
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
          <Users className="size-4 text-marquee" aria-hidden />
          {/* One run of text, "Watch first 21", as its name begins. */}
          <span>
            {labeled && `${t.tabCast} `}
            <span className="tabular-nums">{castCount}</span>
          </span>
          <ChevronDown
            className={cn(
              "size-4 text-muted-foreground transition-transform duration-300",
              panel === "cast" && "rotate-180",
              labeled && "max-sm:hidden lg:hidden",
            )}
            aria-hidden
          />
        </button>
      )}
    </span>
  );
}

function WorkBrief({
  work,
  before,
  panel,
  onTogglePanel,
}: {
  work: WorkNode;
  before: number;
  panel: WorkPanel | null;
  onTogglePanel: (panel: WorkPanel) => void;
}) {
  const { t, titleOf, franchiseLabel } = useI18n();
  const runtime = runtimeOf(work);
  return (
    <m.div
      variants={CONTENTS}
      initial="hidden"
      animate="shown"
      className="flex items-stretch gap-3 sm:gap-4"
    >
      <span className="relative z-10 block h-28 w-[4.7rem] shrink-0 overflow-hidden rounded-thumb bg-muted shadow-lg ring-1 shadow-black/50 ring-tint/15">
        <Poster key={work.id} work={work} loading="eager" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <m.span
          variants={ITEM}
          data-slot="detail-title"
          className="line-clamp-2 pr-24 text-base/snug font-semibold lg:pr-0"
        >
          {titleOf(work)}
        </m.span>
        <m.span
          variants={ITEM}
          className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground"
        >
          <span
            className={`size-2 shrink-0 rounded-full ${FRANCHISE_META[work.franchise].colorClass}`}
            aria-hidden
          />
          {franchiseLabel(work.franchise)}
          {work.phase !== undefined && <span>· {t.phase(work.phase)}</span>}
          <span className="tabular-nums">· {work.releaseDate.slice(0, 4)}</span>
          {runtime && <span className="tabular-nums">· {t.duration(runtime.minutes)}</span>}
        </m.span>
        <m.span variants={ITEM} className="mt-auto flex items-center justify-between gap-2 pt-2">
          <WorkTabs work={work} before={before} panel={panel} onTogglePanel={onTogglePanel} />
          <WatchedToggle work={work} />
        </m.span>
      </span>
    </m.div>
  );
}

function Streaming({ work }: { work: WorkNode }) {
  const { t } = useI18n();
  const here = PROVIDERS[work.id]?.JP;
  if (!here) return null;
  return (
    <Fact icon={MonitorPlay} label={t.streaming}>
      <a
        href={here.link}
        target="_blank"
        rel="noreferrer"
        aria-label={t.streamingOn(here.ids.map((id) => PROVIDER_INFO[id].name).join(", "))}
        className="flex h-5 flex-wrap items-center gap-1 rounded-thumb focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none"
      >
        {here.ids.slice(0, 6).map((id) => (
          <img
            key={id}
            src={`https://image.tmdb.org/t/p/w92${PROVIDER_INFO[id].logo}`}
            alt=""
            title={PROVIDER_INFO[id].name}
            loading="lazy"
            className="size-5 rounded-thumb"
          />
        ))}
      </a>
    </Fact>
  );
}

function Fact({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof Earth;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="flex items-center gap-1 text-xs text-muted-foreground">
        <Icon className="size-3.5" aria-hidden />
        {label}
      </dt>
      <dd className="flex min-w-0 items-center gap-1.5 text-sm">{children}</dd>
    </div>
  );
}

// An Earth: what it is, its number in its color, and how many live there,
// its people listed below.
function EarthHeader({ earth, count }: { earth: EarthId; count: number }) {
  const { t, earthLabel } = useI18n();
  const about = t.earthHome[earth];
  return (
    <m.div
      variants={CONTENTS}
      initial="hidden"
      animate="shown"
      className="flex items-start gap-3 sm:gap-4"
    >
      <m.span
        variants={ITEM}
        className="flex size-11 shrink-0 items-center justify-center rounded-full ring-1 ring-tint/15"
      >
        <span aria-hidden className={cn("size-4 rounded-full", EARTH_META[earth].colorClass)} />
      </m.span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5 pr-24 lg:pr-0">
        <m.span
          variants={ITEM}
          data-slot="detail-title"
          className="block text-base/snug font-semibold text-balance sm:text-xl/snug lg:text-lg/snug"
        >
          {about ?? earthLabel(earth)}
        </m.span>
        <m.span variants={ITEM} className="text-xs text-muted-foreground tabular-nums">
          {about && `${earthLabel(earth)} · `}
          {t.peopleCount(count)}
        </m.span>
      </span>
    </m.div>
  );
}

function RouteHeader({ route }: { route: (typeof ROUTES)[number] }) {
  const { t, locale } = useI18n();
  const ja = locale === "ja";
  const works = routeWorks(route, WORK_GRAPHS.all);
  const { minutes } = totalRuntime(works);
  return (
    <m.div
      variants={CONTENTS}
      initial="hidden"
      animate="shown"
      className="flex items-start gap-3 sm:gap-4"
    >
      <m.span
        variants={ITEM}
        className="flex size-11 shrink-0 items-center justify-center rounded-item bg-marquee/15 text-marquee ring-1 ring-marquee/30"
      >
        <Signpost className="size-5" aria-hidden />
      </m.span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5 pr-24 lg:pr-0">
        <m.span variants={ITEM} className="text-xs text-muted-foreground">
          {t.routes}
        </m.span>
        <m.span
          variants={ITEM}
          data-slot="detail-title"
          className="block text-base/snug font-semibold text-balance sm:text-xl/snug lg:text-lg/snug"
        >
          {ja ? route.titleJa : route.title}
        </m.span>
        <m.span variants={ITEM} className="text-xs text-muted-foreground">
          {ja ? route.summaryJa : route.summary}
          <span className="tabular-nums">
            {" · "}
            {t.routeCount(works.length)}
            {minutes > 0 && ` · ${t.duration(minutes)}`}
          </span>
        </m.span>
      </span>
    </m.div>
  );
}

interface CardItem {
  work: WorkNode;
  note?: string;
}

const TAB =
  "group inline-flex h-8 items-center gap-1.5 rounded-full border border-tint/10 bg-tint/5 pr-2.5 pl-3 text-sm whitespace-nowrap text-foreground/85 transition-colors hover:border-tint/20 hover:bg-tint/10 focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none aria-expanded:border-marquee/40 aria-expanded:bg-marquee/10";

function CastList({
  cast,
  label,
  onPick,
}: {
  cast: ReturnType<typeof charactersIn>;
  label: string;
  onPick: (id: string) => void;
}) {
  const { t, locale, earthLabel } = useI18n();
  return (
    <div className="flex min-h-0 flex-col pt-3">
      <ol
        aria-label={label}
        className="flex max-h-[min(52dvh,26rem)] min-h-0 flex-col gap-1 overflow-y-auto overscroll-contain px-2 pb-2 lg:max-h-none lg:flex-1"
      >
        {cast.map(({ character, appearance }) => {
          const works = characterWorks(character.id).length;
          return (
            <li key={character.id}>
              <button
                type="button"
                onClick={() => onPick(character.id)}
                className="flex w-full items-center gap-3 rounded-item border border-transparent bg-tint/5 p-2 text-left transition-colors hover:bg-tint/9 focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none"
              >
                <Portrait character={character} className="size-10" />
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 text-sm/snug font-medium [word-break:auto-phrase]">
                    {locale === "ja" ? character.nameJa : character.name}
                  </span>
                  <span className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted-foreground">
                    {appearance === "cameo" && (
                      <span className="rounded-full border border-tint/15 px-1.5 text-[0.6875rem]/4">
                        {t.cameo}
                      </span>
                    )}
                    {/* Their Earth, named, and their works as a count: the
                        card they open says the rest. */}
                    <span
                      aria-hidden
                      className={`size-1.5 rounded-full ${EARTH_META[character.earth].colorClass}`}
                    />
                    {earthLabel(character.earth)}
                    <SideCount icon={Film} n={works} label={t.appearsIn(works)} className="ml-1" />
                  </span>
                </span>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function CharacterHeader({ character, count }: { character: Character; count: number }) {
  const { t, locale, earthLabel, titleOf } = useI18n();
  const crossings = CROSSINGS.filter((c) => c.character === character.id);
  return (
    <m.div
      variants={CONTENTS}
      initial="hidden"
      animate="shown"
      className="flex items-start gap-3 sm:gap-4"
    >
      <m.span variants={ITEM}>
        <Portrait character={character} className="size-14 shadow-md shadow-black/15" />
      </m.span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5 pr-24 lg:pr-0">
        <m.span
          variants={ITEM}
          data-slot="detail-title"
          className="block text-base/snug font-semibold text-balance [word-break:auto-phrase] sm:text-xl/snug lg:text-lg/snug"
        >
          {locale === "ja" ? character.nameJa : character.name}
        </m.span>
        <m.span variants={ITEM} className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className={`size-2 rounded-full ${EARTH_META[character.earth].colorClass}`} />
          {earthLabel(character.earth)}
          {/* Our world's Stan Lee is tied to no work: a word on him instead. */}
          {character.earth === "1218" ? (
            <span className="font-semibold text-marquee italic">· {t.excelsior}</span>
          ) : (
            <span className="tabular-nums">· {t.appearsIn(count)}</span>
          )}
        </m.span>
        {character.earth === "1218" && (
          <m.span variants={ITEM} className="mt-1 text-xs/relaxed text-muted-foreground">
            {t.stanLee}
          </m.span>
        )}
        {crossings.map((crossing) => (
          <m.span
            key={crossing.to}
            variants={ITEM}
            className="flex items-center gap-1.5 text-xs text-marquee"
          >
            <MoveRight className="size-3.5 shrink-0" aria-hidden />
            <span
              className={`size-2 shrink-0 rounded-full ${EARTH_META[crossing.to].colorClass}`}
            />
            {t.crossedTo(earthLabel(crossing.to), titleOf(WORK_BY_ID.get(crossing.work)!))}
          </m.span>
        ))}
      </span>
    </m.div>
  );
}

function CardList({
  items,
  label,
  heading,
  showTotal,
  bulk = true,
  onPick,
}: {
  items: CardItem[];
  label: string;
  heading?: string;
  showTotal: boolean;
  bulk?: boolean;
  onPick: (id: string) => void;
}) {
  const { t } = useI18n();
  const watched = useWatched();
  const works = items.map((item) => item.work);
  const { minutes, missing } = totalRuntime(works);
  const left = totalRuntime(works.filter((w) => !watched.has(w.id)));
  return (
    <div className="flex min-h-0 flex-col pt-3">
      {(heading || (showTotal && minutes > 0) || bulk) && (
        <div className="flex min-h-7 items-center justify-between gap-2 px-2 pb-1.5">
          <p className="text-xs text-muted-foreground tabular-nums">
            {heading && <span className="font-medium text-foreground/80">{heading}</span>}
            {showTotal && minutes > 0 && (
              <>
                {t.totalTime(t.duration(minutes), missing)}
                {left.minutes < minutes && ` · ${t.timeLeft(t.duration(left.minutes))}`}
              </>
            )}
          </p>
          {bulk && <BulkWatched works={works} />}
        </div>
      )}
      <ol
        aria-label={label}
        className="flex max-h-[min(52dvh,26rem)] min-h-0 flex-col gap-1 overflow-y-auto overscroll-contain px-2 pb-2 lg:max-h-none lg:flex-1"
      >
        {items.map(({ work, note }) => (
          <WorkRow
            key={work.id}
            id={`card-${work.id}`}
            work={work}
            note={note}
            onSelect={onPick}
            brief
          />
        ))}
      </ol>
    </div>
  );
}
