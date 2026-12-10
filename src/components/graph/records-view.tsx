import {
  ChartColumnBig,
  ChevronRight,
  LayoutGrid,
  ListChecks,
  MapPin,
  Play,
  Route as RouteIcon,
  Users,
} from "lucide-react";
import * as m from "motion/react-m";
import { useMemo } from "react";

import { CHARACTER_BY_ID, CHARACTERS } from "@/data/characters";
import { placeLabel } from "@/data/locations";
import { FRANCHISE_META, isUpcoming, WORKS, type Franchise } from "@/data/works";
import { metCharacters, worksCount } from "@/lib/characters";
import { WORK_BY_ID } from "@/lib/graph/relations";
import { useI18n } from "@/lib/i18n";
import { journeyIndex, RECOMMENDED } from "@/lib/next-up";
import { useNodeArt } from "@/lib/node-art";
import { progressOf, visitedPlaces, type Tally } from "@/lib/progress";
import { cn } from "@/lib/utils";
import { useWatched } from "@/lib/watched";

import { ShareProgress } from "./card-buttons";
import { RouteRows } from "./home/lists";
import { FOCUS, ITEM } from "./home/shared";
import { toneOf } from "./icon-tones";
import { Logo } from "./logo";
import { Portrait } from "./portrait";
import { Poster } from "./poster";
import { ProgressBreakdown } from "./progress-card";

interface Props {
  onOpenWork: (id: string) => void;
  onOpenRoute: (id: string) => void;
  onOpenCharacter: (id: string) => void;
  onOpenPlaces: () => void;
  onMarkInList: () => void;
}

// Every work that's out, franchise by franchise (as the map orders them),
// each in release order, for the collection.
const GROUPS = (Object.keys(FRANCHISE_META) as Franchise[])
  .map((franchise) => ({
    franchise,
    works: WORKS.filter((w) => w.franchise === franchise && !isUpcoming(w)).sort((a, b) =>
      a.releaseDate.localeCompare(b.releaseDate),
    ),
  }))
  .filter((group) => group.works.length > 0);

// How many faces and places the page names before "+N".
const FACES = 18;
const PLACE_CHIPS = 10;

const share = ({ watched, total }: Tally) => (total > 0 ? watched / total : 0);

// The viewer's own page: how far through they are, the MCU phase by phase
// and every franchise, the routes, and every work they've watched, newest
// first; and the picture to share it. Home keeps a summary that leads here.
export function RecordsView({
  onOpenWork,
  onOpenRoute,
  onOpenCharacter,
  onOpenPlaces,
  onMarkInList,
}: Props) {
  const { t, titleOf, locale, franchiseLabel } = useI18n();
  const watched = useWatched();
  const progress = useMemo(() => progressOf(watched), [watched]);
  const next = RECOMMENDED[journeyIndex(watched)];
  const none = progress.works.watched === 0;
  // Everyone met in what's watched, the most widely seen first.
  const met = useMemo(
    () =>
      [...metCharacters(watched)]
        .flatMap((id) => CHARACTER_BY_ID.get(id) ?? [])
        .sort((a, b) => worksCount(b.id) - worksCount(a.id)),
    [watched],
  );
  const visited = useMemo(() => visitedPlaces(watched), [watched]);

  return (
    <main
      aria-label={t.progress}
      className="relative h-dvh overflow-y-auto overscroll-contain hud-ground px-4 pt-6 pb-28 sm:px-6 lg:pt-20 lg:pr-28 lg:pb-10 xl:pt-8 xl:pr-6"
    >
      <m.div
        variants={{ shown: { transition: { staggerChildren: 0.05 } } }}
        initial="hidden"
        animate="shown"
        className="mx-auto flex max-w-5xl flex-col gap-14"
      >
        {/* How far: the ring, the figures, and the picture to share. */}
        <m.header
          variants={ITEM}
          className="flex flex-col items-center gap-6 sm:flex-row sm:items-center sm:gap-8"
        >
          <Ring value={share(progress.works)} />
          <div className="flex min-w-0 flex-1 flex-col items-center gap-2 text-center sm:items-start sm:text-left">
            <h1 className="flex items-center gap-2 text-sm text-marquee">
              <ChartColumnBig className="size-4" aria-hidden />
              {t.progress}
            </h1>
            <p className="font-mono text-4xl font-semibold tabular-nums sm:text-5xl">
              {progress.works.watched}
              <span className="text-2xl text-muted-foreground sm:text-3xl">
                {" "}
                / {progress.works.total}
              </span>
            </p>
            <dl className="flex flex-wrap justify-center gap-x-6 gap-y-1 text-sm sm:justify-start">
              <div className="flex gap-1.5">
                <dt className="text-muted-foreground">{t.statTime}</dt>
                <dd className="tabular-nums">{t.duration(progress.minutes.watched)}</dd>
              </div>
              <div className="flex gap-1.5">
                <dt className="text-muted-foreground">{t.homeTimeLeft}</dt>
                <dd className="tabular-nums">
                  {t.duration(progress.minutes.total - progress.minutes.watched)}
                </dd>
              </div>
            </dl>
            <p className="text-xs text-muted-foreground">{t.progressNote}</p>
          </div>
          {!none && <ShareProgress progress={progress} prominent />}
        </m.header>

        {none && (
          // Nothing yet: say how to start, rather than a page of zeros.
          <m.section
            variants={ITEM}
            className="flex flex-col items-center gap-4 rounded-surface border border-marquee/30 bg-marquee/5 px-6 py-8 text-center"
          >
            <p className="max-w-md text-sm text-foreground/85">{t.nothingWatched}</p>
            <div className="flex flex-wrap justify-center gap-2">
              {next && (
                <button
                  type="button"
                  onClick={() => onOpenWork(next.id)}
                  className={cn(
                    CTA,
                    "border-marquee bg-marquee text-background hover:bg-marquee/90",
                  )}
                >
                  <Play className="size-4" aria-hidden />
                  {t.recordsStartWith(titleOf(next))}
                </button>
              )}
              <button type="button" onClick={onMarkInList} className={CTA}>
                <ListChecks className="size-4" aria-hidden />
                {t.homeMarkMany}
              </button>
            </div>
          </m.section>
        )}

        {next && !none && (
          <m.section variants={ITEM} aria-labelledby="records-next">
            <Heading id="records-next" icon={Play}>
              {t.homeNext}
            </Heading>
            <button
              type="button"
              onClick={() => onOpenWork(next.id)}
              className={cn(
                "group flex w-full items-center gap-4 rounded-surface bg-tint/5 p-3 text-left transition-colors hover:bg-tint/10",
                FOCUS,
              )}
            >
              <Art id={next.id} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-base font-medium">{titleOf(next)}</span>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {t.homeRailCount(RECOMMENDED.indexOf(next) + 1, RECOMMENDED.length)}
                </span>
              </span>
              <ChevronRight
                className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                aria-hidden
              />
            </button>
          </m.section>
        )}

        <m.section variants={ITEM}>
          <ProgressBreakdown progress={progress} />
        </m.section>

        {met.length > 0 && (
          <m.section variants={ITEM} aria-labelledby="records-met">
            <Heading id="records-met" icon={Users}>
              {t.recordsMet(met.length, CHARACTERS.length)}
            </Heading>
            <ul className="flex flex-wrap items-center gap-2">
              {met.slice(0, FACES).map((character) => {
                const name = locale === "ja" ? character.nameJa : character.name;
                return (
                  <li key={character.id}>
                    <button
                      type="button"
                      onClick={() => onOpenCharacter(character.id)}
                      title={name}
                      aria-label={name}
                      className={cn(
                        "block size-11 overflow-hidden rounded-full ring-1 ring-marquee/40 transition hover:ring-2 hover:ring-marquee",
                        FOCUS,
                      )}
                    >
                      <Portrait character={character} className="size-full" />
                    </button>
                  </li>
                );
              })}
              {met.length > FACES && (
                <li className="pl-1 font-mono text-xs text-muted-foreground tabular-nums">
                  +{met.length - FACES}
                </li>
              )}
            </ul>
          </m.section>
        )}

        {visited.earth.length + visited.space > 0 && (
          <m.section variants={ITEM} aria-labelledby="records-visited">
            <Heading id="records-visited" icon={MapPin}>
              {t.recordsVisited(visited.earth.length + visited.space)}
            </Heading>
            <div className="flex flex-wrap items-center gap-1.5">
              {visited.earth.slice(0, PLACE_CHIPS).map((spot) => (
                <span
                  key={spot.key}
                  className="rounded-full border border-tint/15 bg-tint/5 px-2.5 py-1 text-xs"
                >
                  {placeLabel(spot, locale === "ja")}
                </span>
              ))}
              {visited.earth.length > PLACE_CHIPS && (
                <span className="px-1 font-mono text-xs text-muted-foreground tabular-nums">
                  +{visited.earth.length - PLACE_CHIPS}
                </span>
              )}
              {visited.space > 0 && (
                <span className="px-1 text-xs text-muted-foreground">
                  {t.recordsInSpace(visited.space)}
                </span>
              )}
              <button
                type="button"
                onClick={onOpenPlaces}
                className={cn(
                  "ml-auto inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs text-marquee transition-colors hover:bg-marquee/10",
                  FOCUS,
                )}
              >
                {t.recordsOnGlobe}
                <ChevronRight className="size-3.5" aria-hidden />
              </button>
            </div>
          </m.section>
        )}

        <m.section variants={ITEM} aria-labelledby="records-routes">
          <Heading id="records-routes" icon={RouteIcon}>
            {t.routes}
          </Heading>
          <RouteRows onPick={onOpenRoute} size="large" />
        </m.section>

        {/* Every work out, by franchise and in release order within each:
            those watched lit, the rest dim, so what's left shows as plainly
            as what's done. */}
        <m.section variants={ITEM} aria-labelledby="records-all">
          <Heading id="records-all" icon={LayoutGrid}>
            {t.recordsAll(progress.works.watched, progress.works.total)}
          </Heading>
          <div className="flex flex-col gap-6">
            {GROUPS.map(({ franchise, works }) => {
              const seen = works.filter((w) => watched.has(w.id)).length;
              return (
                <section key={franchise} aria-label={franchiseLabel(franchise)}>
                  <h3 className="mb-2 flex items-center gap-2 text-xs">
                    <span
                      className={cn("size-2 rounded-full", FRANCHISE_META[franchise].colorClass)}
                      aria-hidden
                    />
                    <span className="font-medium text-foreground/85">
                      {franchiseLabel(franchise)}
                    </span>
                    <span className="font-mono text-muted-foreground tabular-nums">
                      {t.worksOf(seen, works.length)}
                    </span>
                  </h3>
                  <ul className="grid grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))] gap-2 sm:grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))]">
                    {works.map((work) => {
                      const on = watched.has(work.id);
                      return (
                        <li key={work.id}>
                          <button
                            type="button"
                            onClick={() => onOpenWork(work.id)}
                            title={titleOf(work)}
                            aria-label={`${titleOf(work)}${on ? t.watchedSuffix : ""}`}
                            className={cn(
                              "block w-full rounded-thumb transition",
                              on
                                ? "ring-2 ring-marquee/70 hover:brightness-125"
                                : "opacity-35 grayscale hover:opacity-80 hover:grayscale-0",
                              FOCUS,
                            )}
                          >
                            <Art id={work.id} fill />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}
          </div>
        </m.section>
      </m.div>
    </main>
  );
}

const CTA =
  "inline-flex h-10 items-center gap-2 rounded-full border border-tint/20 bg-tint/5 px-4 text-sm font-medium transition-colors hover:bg-tint/10 focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none";

function Heading({
  id,
  icon: Icon,
  children,
}: {
  id: string;
  icon: typeof Play;
  children: React.ReactNode;
}) {
  return (
    <h2
      id={id}
      className="mb-3 flex items-center gap-2 border-b border-tint/10 pb-2 font-mono text-xs text-marquee"
    >
      <Icon className="size-3.5" style={toneOf(Icon)} aria-hidden />
      {children}
    </h2>
  );
}

// A work's picture, a poster or its title logo as Settings has it.
function Art({ id, fill = false }: { id: string; fill?: boolean }) {
  const [art] = useNodeArt();
  const work = WORK_BY_ID.get(id)!;
  return (
    <span
      className={cn(
        "relative block shrink-0 overflow-hidden rounded-thumb bg-muted ring-1 ring-tint/15",
        art === "logo"
          ? fill
            ? "aspect-5/3 w-full"
            : "h-12 w-20"
          : fill
            ? "aspect-2/3 w-full"
            : "h-18 w-12",
      )}
    >
      {art === "logo" ? <Logo work={work} /> : <Poster work={work} compact />}
    </span>
  );
}

// How far, as a ring of light round the share.
function Ring({ value }: { value: number }) {
  const size = 168;
  const c = size / 2;
  const r = 64;
  const length = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0 text-marquee" style={{ width: size, height: size }}>
      <svg width={size} height={size} aria-hidden className="absolute inset-0 -rotate-90">
        <circle
          cx={c}
          cy={c}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.14}
          strokeWidth={10}
        />
        <circle
          cx={c}
          cy={c}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth={10}
          strokeLinecap="round"
          strokeDasharray={length}
          strokeDashoffset={length * (1 - value)}
          className="drop-shadow-[0_0_8px_var(--marquee)] transition-[stroke-dashoffset] duration-700"
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-mono text-3xl font-semibold text-foreground tabular-nums">
        {Math.round(value * 100)}
        <span className="text-base text-muted-foreground">%</span>
      </span>
    </div>
  );
}
