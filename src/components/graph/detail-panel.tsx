import {
  CalendarDays,
  ChevronsDownUp,
  ChevronsUpDown,
  ChevronLeft,
  CheckCheck,
  Clock,
  Earth,
  Library,
  ListOrdered,
  ListVideo,
  MoveRight,
  MonitorPlay,
  Shapes,
  Users,
  X,
  Film,
} from "lucide-react";
import { AnimatePresence, type Variants } from "motion/react";
import * as m from "motion/react-m";
import { useRef, useState } from "react";

import { CHARACTER_BY_ID, type Character } from "@/data/characters";
import { CROSSINGS } from "@/data/crossings";
import { EPISODES, type Episode } from "@/data/episodes";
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
import { useBulkMark } from "@/lib/bulk-mark";
import { characterWorks, charactersIn, peopleOf } from "@/lib/characters";
import { WORK_BY_ID, WORK_GRAPHS, type WorkGraph } from "@/lib/graph/relations";
import { routeWorks, watchFirst } from "@/lib/graph/watch-order";
import { useI18n } from "@/lib/i18n";
import { daysUntil, formatRelease } from "@/lib/release-date";
import { runtimeOf, totalRuntime } from "@/lib/runtime";
import { usePhone } from "@/lib/use-wide";
import { cn } from "@/lib/utils";
import { useRouteScope, useWatchFirstScope } from "@/lib/watch-first-scope";
import { useWatched } from "@/lib/watched";

import { ICON_BUTTON, WatchedToggle } from "./card-buttons";
import { toneOf } from "./icon-tones";
import { ICON } from "./icons";
import { EarthTag, FranchiseTag, MediumChip } from "./medium-badge";
import { Portrait } from "./portrait";
import { Poster } from "./poster";
import { SideCount } from "./side-list";
import type { CardSize, CardView, WorkPanel } from "./use-card";
import { useOutsideClose } from "./use-outside-close";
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
  const compact = size === "small";
  const brief = size === "medium";
  const work = view?.kind === "work" ? WORK_BY_ID.get(view.id) : undefined;
  const route = view?.kind === "route" ? ROUTES.find((r) => r.id === view.id) : undefined;
  const ja = locale === "ja";
  const character = view?.kind === "character" ? CHARACTER_BY_ID.get(view.id) : undefined;
  const earth = view?.kind === "earth" ? view.id : undefined;
  const labelOf = (card: CardView) => {
    if (card.kind === "work") return titleOf(WORK_BY_ID.get(card.id)!);
    if (card.kind === "earth") return t.earthHome[card.id] ?? earthLabel(card.id);
    if (card.kind === "character") {
      const { name, nameJa } = CHARACTER_BY_ID.get(card.id)!;
      return ja ? nameJa : name;
    }
    const { title, titleJa } = ROUTES.find((r) => r.id === card.id)!;
    return ja ? titleJa : title;
  };

  // What the card lists, in watch order: a work's prerequisites (when
  // folded out), a route's works, or a character's, cameos marked.
  const allSteps = work ? watchFirst(work.id, graph) : [];
  // Everything it builds on, or only what it builds on directly (a toggle
  // over the list, remembered).
  const [scope, setScope] = useWatchFirstScope();
  const directCount = allSteps.filter((s) => s.direct).length;
  const steps = scope === "direct" ? allSteps.filter((s) => s.direct) : allSteps;
  // A route's own works, or with all they build on (a toggle, remembered).
  const [routeScope, setRouteScope] = useRouteScope();
  const routeOwn = route ? routeWorks(route, WORK_GRAPHS.all) : [];
  const routeAll = route ? routeWorks(route, WORK_GRAPHS.all, true) : [];
  const items: CardItem[] | null = route
    ? (routeScope === "all" ? routeAll : routeOwn).map((w) => ({ work: w }))
    : character
      ? characterWorks(character.id).map(({ work: w, appearance }) => ({
          work: w,
          note: appearance === "cameo" ? t.cameo : undefined,
        }))
      : view?.kind === "work" && view.panel === "before"
        ? steps
        : null;
  // A series' episodes (folded out).
  const episodes =
    work && view?.kind === "work" && view.panel === "episodes" ? (EPISODES[work.id] ?? null) : null;
  // Who's in a work (folded out), or everyone on an Earth.
  const cast = earth
    ? peopleOf(earth).map((c) => ({ character: c, appearance: "main" as const }))
    : work && view?.kind === "work" && view.panel === "cast"
      ? charactersIn(work.id)
      : null;
  const cardKey = view ? `${view.kind}:${view.id}` : "";
  const cardRef = useRef<HTMLDivElement>(null);
  const phone = usePhone();
  useOutsideClose(cardRef, view !== null, cardKey, onClose);

  // Along the card's top right: one button to fold the card to its brief
  // form or open it in full, and ✕. Folded to a bar, a work's watched
  // toggle comes up beside them.
  const controls = view && (
    <m.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3, delay: 0.15 }}
      className="flex shrink-0 items-center gap-0.5"
    >
      {compact && work && (
        <span className="mr-2">
          <WatchedToggle work={work} />
        </span>
      )}
      <button
        type="button"
        onClick={() => onResize(size === "large" ? -1 : 1)}
        className={ICON_BUTTON}
        aria-label={size === "large" ? t.collapseCard : t.expandCard}
        title={size === "large" ? t.collapseCard : t.expandCard}
      >
        {size === "large" ? (
          <ChevronsDownUp className="size-4" />
        ) : (
          <ChevronsUpDown className="size-4" />
        )}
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
    // The card floats at the top in the middle, over everything (on the
    // widest screens just under the bar along the top, which stays in
    // reach); a click outside it closes it.
    <div
      data-slot="detail-card"
      className="pointer-events-none fixed inset-x-0 top-0 right-(--pane) z-45 flex justify-center sm:top-6 sm:px-4 xl:top-[calc(var(--top)+1.5rem)]"
    >
      {/* The card floats in and out once; moving to another work or route
            only replays its contents, so it stays in place. */}
      <AnimatePresence>
        {view && (work || route || character || earth) && (
          <m.div
            key="detail-panel"
            ref={cardRef}
            // On a phone a sheet, sliding down from the top edge and back up
            // (a swipe up on its grip sends it, one down unfolds it);
            // wider, a card floating in.
            initial={phone ? { y: "-100%" } : { y: -16, scale: 0.96 }}
            animate={phone ? { y: 0 } : { y: 0, scale: 1 }}
            exit={
              phone
                ? { y: "-100%", transition: { duration: 0.22, ease: "easeIn" } }
                : {
                    opacity: 0,
                    y: -10,
                    scale: 0.97,
                    transition: { duration: 0.18, ease: "easeIn" },
                  }
            }
            transition={FLOAT}
            data-compact={compact || undefined}
            className="group/card pointer-events-auto relative flex max-h-[85dvh] w-full max-w-xl flex-col px-4 pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-6 data-compact:pt-[calc(env(safe-area-inset-top)+0.5rem)] data-compact:pb-5 sm:max-h-[calc(100dvh-10rem)] sm:py-3 sm:data-compact:py-2 lg:max-h-[calc(100dvh-3rem)] lg:px-5 lg:py-4 xl:max-h-[calc(100dvh-var(--top)-3.5rem)]"
          >
            <m.div
              aria-hidden
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.4, ease: "easeOut" }}
              className="pointer-events-none absolute inset-0 overflow-hidden rounded-b-surface hud-glass max-sm:border-x-0 max-sm:border-t-0 sm:rounded-surface"
            >
              {work && <PosterWash work={work} />}
            </m.div>
            {/* Picking works in its list: the card's edge glows, as the
                screen's does in the list of works. */}
            <div
              aria-hidden
              className="select-glow on-card hidden rounded-b-surface group-has-data-marking/card:block sm:rounded-surface"
            />

            {compact ? (
              // Folded: a line saying what's selected; tapping it unfolds.
              <div className="relative flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onResize(1)}
                  data-slot="detail-title"
                  className="min-w-0 flex-1 truncate rounded-full py-1 text-left text-xs font-semibold focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none"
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
                {/* The buttons sit in the card's corner. */}
                <div className="relative flex shrink-0 items-start gap-3">
                  <div className="min-w-0 flex-1">
                    {previous && (
                      <button
                        type="button"
                        onClick={onBack}
                        aria-label={t.backTo(labelOf(previous))}
                        className="mb-2 -ml-2 flex max-w-[calc(100%-4rem)] items-center gap-0.5 rounded-full py-0.5 pr-2 pl-1 text-xs text-muted-foreground transition-colors hover:bg-tint/10 hover:text-foreground"
                      >
                        <ChevronLeft className="size-4 shrink-0" aria-hidden />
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
                    {route && (
                      <RouteHeader key={route.id} route={route} all={routeScope === "all"} />
                    )}
                    {earth && <EarthHeader key={earth} earth={earth} count={cast?.length ?? 0} />}
                    {character && (
                      <CharacterHeader
                        key={character.id}
                        character={character}
                        count={items?.length ?? 0}
                      />
                    )}
                  </div>
                  <div className="absolute top-0 right-0 z-20">{controls}</div>
                </div>

                <AnimatePresence initial={false}>
                  {!brief &&
                    ((items && items.length > 0) ||
                      (cast && cast.length > 0) ||
                      (episodes && episodes.length > 0)) && (
                      <m.div
                        // Switching tabs replays the fold.
                        key={`${cardKey}:${cast ? "cast" : episodes ? "episodes" : "list"}`}
                        // A list of a few keeps at least 10rem as the card
                        // shortens, so it never folds to nothing; closing takes
                        // that floor down with it, at once.
                        initial={{ height: 0, minHeight: 0, opacity: 0 }}
                        animate={{
                          height: "auto",
                          minHeight: (cast ?? episodes ?? items ?? []).length > 2 ? 160 : 0,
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
                        {episodes ? (
                          <EpisodeList episodes={episodes} label={t.episodesOf(titleOf(work!))} />
                        ) : cast ? (
                          <CastList
                            cast={cast}
                            label={work ? t.charactersIn(titleOf(work)) : labelOf(view)}
                            onPick={onCharacter}
                          />
                        ) : (
                          <CardList
                            items={items!}
                            tool={
                              // Only where there's more than the work's or
                              // route's own.
                              route
                                ? routeOwn.length < routeAll.length && (
                                    <ScopeSwitch
                                      label={t.routeWithAll}
                                      on={routeScope === "all"}
                                      onChange={(on) => setRouteScope(on ? "all" : "direct")}
                                    />
                                  )
                                : view?.kind === "work" &&
                                  view.panel === "before" &&
                                  directCount < allSteps.length && (
                                    <ScopeSwitch
                                      label={t.watchFirstDirect}
                                      on={scope === "direct"}
                                      onChange={(on) => setScope(on ? "direct" : "all")}
                                    />
                                  )
                            }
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
  const { t, titleOf, locale } = useI18n();
  const runtime = runtimeOf(work);
  const upcoming = isUpcoming(work);
  const days = daysUntil(work);
  return (
    <m.div
      variants={CONTENTS}
      initial="hidden"
      animate="shown"
      className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 sm:gap-x-5"
    >
      <span className="relative z-10 row-span-1 block h-24 w-16 shrink-0 overflow-hidden rounded-thumb bg-muted shadow-lg ring-1 shadow-black/50 ring-tint/15 sm:row-span-2 sm:h-44 sm:w-[7.35rem]">
        <Poster key={work.id} work={work} loading="eager" />
      </span>
      <span className="flex min-w-0 flex-col gap-2 self-center sm:self-start">
        <m.span variants={ITEM} className="block">
          <span
            data-slot="detail-title"
            className="block pr-24 text-base/snug font-semibold tracking-tight text-balance sm:text-xl/snug"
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
      {/* What it is, as a list of properties: a name and its value a row. */}
      <m.dl variants={ITEM} className="col-span-2 flex flex-col sm:col-span-1 sm:col-start-2">
        <Fact icon={Shapes} label={t.factMedium}>
          <MediumChip medium={mediumOf(work)} />
        </Fact>
        <Fact icon={Library} label={t.franchise}>
          <FranchiseTag franchise={work.franchise} />
          {/* An MCU work's phase goes with its franchise. */}
          {work.phase !== undefined && (
            <span className="truncate text-muted-foreground">{t.phase(work.phase)}</span>
          )}
        </Fact>
        <Fact icon={Earth} label={t.earth}>
          <span className="flex flex-wrap gap-1">
            {earthsOf(work).map((earth) => (
              <EarthTag key={earth} earth={earth} />
            ))}
          </span>
        </Fact>
        <Fact icon={CalendarDays} label={upcoming ? t.factComing : t.factReleased}>
          <span
            className={cn("flex items-baseline gap-2 tabular-nums", upcoming && "text-marquee")}
          >
            {formatRelease(work, locale)}
            {days !== null && days >= 0 && (
              <span className="text-xs whitespace-nowrap text-muted-foreground">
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
        className="col-span-2 flex items-center justify-between gap-3 border-t border-tint/8 pt-3"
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
  const { t, titleOf } = useI18n();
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
          className="line-clamp-2 pr-24 text-base/snug font-semibold"
        >
          {titleOf(work)}
        </m.span>
        <m.span
          variants={ITEM}
          className="mt-1 flex flex-wrap items-center gap-x-1 text-xs text-muted-foreground"
        >
          <FranchiseTag franchise={work.franchise} small />
          {work.phase !== undefined && <span>{t.phase(work.phase)}</span>}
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
    <div className="grid min-h-7 grid-cols-[7.5rem_minmax(0,1fr)] items-center gap-2 text-xs">
      <dt className="flex items-center gap-2 whitespace-nowrap text-muted-foreground">
        {/* Each property's icon in a color of its own (see icon-tones.ts). */}
        <Icon style={toneOf(Icon)} className="size-4 shrink-0" strokeWidth={2.1} />
        {label}
      </dt>
      <dd className="flex min-w-0 items-center gap-2">{children}</dd>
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
      <span className="flex min-w-0 flex-1 flex-col gap-0.5 pr-24">
        <m.span
          variants={ITEM}
          data-slot="detail-title"
          className="block text-base/snug font-semibold tracking-tight text-balance sm:text-xl/snug"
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

function RouteHeader({ route, all }: { route: (typeof ROUTES)[number]; all: boolean }) {
  const { t, locale } = useI18n();
  const ja = locale === "ja";
  // Counted as the list below is: its own works, or with all before them.
  const works = routeWorks(route, WORK_GRAPHS.all, all);
  const { minutes } = totalRuntime(works);
  return (
    <m.div
      variants={CONTENTS}
      initial="hidden"
      animate="shown"
      className="flex items-start gap-3 sm:gap-4"
    >
      <span className="flex min-w-0 flex-1 flex-col gap-1 pr-24">
        {/* What it is, small: the route's icon and its kind, side by side. */}
        <m.span variants={ITEM} className="flex items-center gap-2 text-xs text-muted-foreground">
          <ICON.route className="size-4" style={toneOf(ICON.route)} aria-hidden />
          {t.routes}
        </m.span>
        <m.span
          variants={ITEM}
          data-slot="detail-title"
          className="block text-base/snug font-semibold tracking-tight text-balance sm:text-xl/snug"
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

// A series' episodes, one a row: its number, its title (Japanese where
// TMDB has one), and when it aired and how long it runs. One still to air
// is quieter.
function EpisodeList({ episodes, label }: { episodes: Episode[]; label: string }) {
  const { t, locale } = useI18n();
  const today = new Date().toISOString().slice(0, 10);
  return (
    <ol
      aria-label={label}
      className="mt-3 flex max-h-[min(52dvh,26rem)] min-h-0 flex-col overflow-y-auto overscroll-contain px-1 pb-1"
    >
      {episodes.map((e) => {
        const title = (locale === "ja" && e.titleJa) || e.title || t.episodeNumber(e.n);
        const ahead = !!e.date && e.date > today;
        return (
          <li
            key={e.n}
            className={cn(
              "flex min-h-10 items-center gap-3 rounded-item px-2 text-xs",
              ahead && "text-muted-foreground",
            )}
          >
            <span className="w-6 shrink-0 text-right font-mono text-muted-foreground tabular-nums">
              {e.n}
            </span>
            <span className="min-w-0 flex-1 truncate">{title}</span>
            <span className="shrink-0 font-mono text-muted-foreground tabular-nums">
              {e.date?.replaceAll("-", ".")}
              {e.minutes ? ` · ${t.duration(e.minutes)}` : ""}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

// A fold-out's tab: quiet text with its count in a small badge, lit only
// while open.
export const TAB =
  "group inline-flex h-7 items-center gap-2 rounded-item px-2 text-xs whitespace-nowrap text-muted-foreground transition-colors hover:bg-tint/8 hover:text-foreground focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none aria-expanded:bg-tint/10 aria-expanded:text-foreground";
// How much a list shows, as a small switch in its heading's row: on, the
// list narrows to the nearest works (a work's) or widens to all before
// them (a route's). A switch, not tabs, so it isn't taken for the card's.
function ScopeSwitch({
  label,
  on,
  onChange,
}: {
  label: string;
  on: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className="group inline-flex h-7 shrink-0 items-center gap-2 rounded-item px-2 text-xs whitespace-nowrap text-muted-foreground transition-colors hover:bg-tint/8 hover:text-foreground focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none aria-checked:text-foreground"
    >
      <span
        aria-hidden
        className="group-aria-checked: relative h-4 w-7 shrink-0 rounded-full bg-tint/15 transition-colors group-aria-checked:bg-marquee"
      >
        <span className="absolute top-0.5 left-0.5 size-3 rounded-full bg-foreground/80 shadow-sm transition-transform duration-200 group-aria-checked:translate-x-3 group-aria-checked:bg-background" />
      </span>
      {label}
    </button>
  );
}

export const TAB_COUNT =
  "rounded-item bg-tint/10 px-1 font-mono text-xs/4 tabular-nums text-foreground/80";

function CastList({
  cast,
  label,
  onPick,
}: {
  cast: ReturnType<typeof charactersIn>;
  label: string;
  onPick: (id: string) => void;
}) {
  const { t, locale } = useI18n();
  return (
    <div className="flex min-h-0 flex-col pt-3">
      <ol
        aria-label={label}
        className="flex max-h-[min(52dvh,26rem)] min-h-0 flex-col gap-px overflow-y-auto overscroll-contain px-1 pb-1"
      >
        {cast.map(({ character, appearance }) => {
          const works = characterWorks(character.id).length;
          return (
            <li key={character.id}>
              <button
                type="button"
                onClick={() => onPick(character.id)}
                className="flex w-full items-center gap-3 rounded-item p-2 text-left transition-colors hover:bg-tint/7 focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none"
              >
                <Portrait character={character} className="size-8" />
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-1 text-xs/snug font-medium [word-break:auto-phrase]">
                    {locale === "ja" ? character.nameJa : character.name}
                  </span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-x-1 gap-y-0.5 text-xs text-muted-foreground">
                    {appearance === "cameo" && (
                      <span className="rounded-full border border-tint/15 px-2 text-xs/4">
                        {t.cameo}
                      </span>
                    )}
                    {/* Their Earth, named, and their works as a count: the
                        card they open says the rest. */}
                    <EarthTag earth={character.earth} small />
                    <SideCount icon={Film} n={works} label={t.appearsIn(works)} className="ml-1" />
                  </span>
                </span>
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
      <span className="flex min-w-0 flex-1 flex-col gap-0.5 pr-24">
        <m.span
          variants={ITEM}
          data-slot="detail-title"
          className="block text-base/snug font-semibold tracking-tight text-balance [word-break:auto-phrase] sm:text-xl/snug"
        >
          {locale === "ja" ? character.nameJa : character.name}
        </m.span>
        <m.span variants={ITEM} className="flex items-center gap-2 text-xs text-muted-foreground">
          <EarthTag earth={character.earth} small />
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
            className="flex items-center gap-2 text-xs text-marquee"
          >
            <MoveRight className="size-4 shrink-0" aria-hidden />
            <EarthTag earth={crossing.to} small />
            {t.crossedTo(earthLabel(crossing.to), titleOf(WORK_BY_ID.get(crossing.work)!))}
          </m.span>
        ))}
      </span>
    </m.div>
  );
}

// A small action at a card list's head: mark several, and Done.
const LIST_ACTION =
  "inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs whitespace-nowrap text-muted-foreground transition-colors hover:bg-tint/10 hover:text-foreground focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none";

function CardList({
  items,
  label,
  heading,
  showTotal,
  onPick,
  tool,
}: {
  items: CardItem[];
  // A control over the list, such as how much of it to show, beside
  // Mark several.
  tool?: React.ReactNode;
  label: string;
  heading?: string;
  showTotal: boolean;
  onPick: (id: string) => void;
}) {
  const { t } = useI18n();
  const watched = useWatched();
  const works = items.map((item) => item.work);
  const { minutes, missing } = totalRuntime(works);
  const left = totalRuntime(works.filter((w) => !watched.has(w.id)));
  // Marking several of the list at once, as in the works' list: each tap
  // flips a work, kept at once; Done leaves it as it is.
  const [marking, setMarking] = useState(false);
  const bulk = useBulkMark();
  const markable = works.some((w) => !isUpcoming(w));
  return (
    <div data-marking={marking || undefined} className="flex min-h-0 flex-col pt-3">
      {(heading || (showTotal && minutes > 0) || markable || tool) && (
        <div className="flex min-h-7 items-center justify-between gap-2 px-2 pb-2">
          <p className="min-w-0 truncate text-xs text-muted-foreground tabular-nums">
            {heading && <span className="font-medium text-foreground/80">{heading}</span>}
            {showTotal && minutes > 0 && (
              <>
                {t.totalTime(t.duration(minutes), missing)}
                {left.minutes < minutes && ` · ${t.timeLeft(t.duration(left.minutes))}`}
              </>
            )}
          </p>
          <span className="flex shrink-0 items-center gap-1">
            {tool}
            {markable && (
              <button
                type="button"
                onClick={() => {
                  if (marking) bulk.reset();
                  setMarking(!marking);
                }}
                aria-pressed={marking}
                className={cn(
                  LIST_ACTION,
                  marking && "bg-marquee text-background hover:bg-marquee/90 hover:text-background",
                )}
              >
                <CheckCheck className="size-4" aria-hidden />
                {marking ? t.bulkDone : t.selectWorks}
              </button>
            )}
          </span>
        </div>
      )}
      <ol
        aria-label={label}
        className="flex max-h-[min(52dvh,26rem)] min-h-0 flex-col gap-px overflow-y-auto overscroll-contain px-1 pb-1"
      >
        {items.map(({ work, note }) => (
          <WorkRow
            key={work.id}
            id={`card-${work.id}`}
            work={work}
            note={note}
            check={
              marking
                ? {
                    checked: bulk.isOn(work.id),
                    changed: bulk.changed(work.id),
                    disabled: isUpcoming(work),
                  }
                : undefined
            }
            onSelect={marking ? () => bulk.flip(work.id) : onPick}
            brief
          />
        ))}
      </ol>
    </div>
  );
}
