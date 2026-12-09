import {
  CalendarClock,
  ChartColumnBig,
  History,
  LayoutGrid,
  Milestone,
  Play,
  Route as RouteIcon,
} from "lucide-react";
import * as m from "motion/react-m";
import { useMemo, useState } from "react";

import { WORKS, type WorkNode } from "@/data/works";
import type { ViewMode } from "@/lib/graph/layout";
import { useI18n } from "@/lib/i18n";
import { journeyIndex, RECOMMENDED } from "@/lib/next-up";
import { progressOf } from "@/lib/progress";
import { cn } from "@/lib/utils";
import { useWatched } from "@/lib/watched";

import { Brand } from "../brand";
import type { DisplayTarget } from "../views";
import { Horizon } from "./horizon";
import { Coming, RouteRows } from "./lists";
import { MiniMap } from "./mini-map";
import { CaughtUp, NextWork, UpNext } from "./next-work";
import { Rail } from "./rail";
import { FranchiseBars, Gauge, PhaseBars, WorkCells, YearBars } from "./readouts";
import { ITEM, Widget } from "./shared";

interface Props {
  // The work whose card is open, marked on the map.
  selectedId: string | null;
  // Each opens its card here, over home; only the links named for a view
  // (and the bar) move to it.
  onOpenWork: (id: string) => void;
  onOpenProgress: () => void;
  onOpenRoute: (id: string) => void;
  onOpenCharacter: (id: string) => void;
  onExplore: (target: DisplayTarget, order?: ViewMode) => void;
  // The map, at the work its preview was showing (or the open card's).
  onOpenMap: (id: string | null) => void;
  onMarkInList: () => void;
}

export function HomeView({
  selectedId,
  onOpenWork,
  onOpenProgress,
  onOpenRoute,
  onOpenCharacter,
  onExplore,
  onOpenMap,
  onMarkInList,
}: Props) {
  const { t, titleOf } = useI18n();
  const watched = useWatched();
  const index = useMemo(() => journeyIndex(watched), [watched]);
  const progress = useMemo(() => progressOf(watched), [watched]);
  // The work home's map is showing, which the globe beneath follows.
  const [showing, setShowing] = useState<string | null>(null);
  const next: WorkNode | undefined = RECOMMENDED[index];

  return (
    <main
      aria-label={t.displayHome}
      className={cn(
        "relative h-dvh overflow-y-auto overscroll-contain hud-ground lg:overflow-hidden",
        // Clear of the command bar: along the bottom on phones, the controls'
        // column on the right (lg), then the bar along the top (xl).
        "px-4 pt-5 pb-28 sm:px-6 lg:pt-20 lg:pr-28 lg:pb-5 lg:pl-4 xl:pt-20 xl:pr-4",
      )}
    >
      <m.div
        variants={{ shown: { transition: { staggerChildren: 0.05 } } }}
        initial="hidden"
        animate="shown"
        className="mx-auto flex max-w-[120rem] flex-col gap-8 lg:grid lg:h-full lg:grid-cols-[var(--side-width)_minmax(0,1fr)_var(--side-width)] lg:gap-6 xl:gap-10"
      >
        {/* What this is, above everything on a phone; a computer has it in
            the bar along the top, and in between it sits over the left
            column. */}
        <header className="order-0 lg:absolute lg:top-6 lg:left-6 xl:hidden">
          <Brand tagline />
        </header>
        <Column>
          <Widget
            icon={Play}
            title={t.homeNext}
            actions={[{ label: t.homeMarkMany, onClick: onMarkInList }]}
            className="order-1 lg:order-0"
          >
            {/* Where it falls in the order: on a computer the scale above
                the map says so. */}
            <p className="-mt-1 font-mono text-xs text-muted-foreground tabular-nums lg:hidden">
              {t.homeRailCount(Math.min(index + 1, RECOMMENDED.length), RECOMMENDED.length)}
            </p>
            {next ? (
              <NextWork work={next} onOpen={onOpenWork} onOpenCharacter={onOpenCharacter} />
            ) : (
              <CaughtUp />
            )}
            <UpNext index={index} watched={watched} onOpen={onOpenWork} />
          </Widget>
          <Widget
            icon={ChartColumnBig}
            title={t.progress}
            actions={[{ label: t.homeOpenRecords, onClick: onOpenProgress }]}
            className="order-3 lg:order-0"
          >
            <Gauge works={progress.works} minutes={progress.minutes} />
            <PhaseBars phases={progress.phases} />
            <FranchiseBars franchises={progress.franchises} />
          </Widget>
        </Column>

        {/* The middle: the map and the globe beneath the order's scale (a
            computer's alone: the scale's too fine on a phone, and the next
            work says where it falls). */}
        <m.div variants={ITEM} className="relative hidden min-h-0 flex-col gap-6 lg:-mb-5 lg:flex">
          <section aria-label={t.homeJourney} className="relative z-10 flex flex-col gap-1.5">
            <div className="flex items-baseline gap-2 font-mono text-xs">
              <Milestone className="size-3.5 self-center text-marquee" aria-hidden />
              <h2 className="shrink-0 whitespace-nowrap text-marquee">{t.homeJourney}</h2>
              <span className="min-w-0 truncate text-muted-foreground tabular-nums">
                {t.homeRailCount(Math.min(index + 1, RECOMMENDED.length), RECOMMENDED.length)}
                {next && ` · ${titleOf(next)}`}
              </span>
            </div>
            <Rail index={index} watched={watched} />
          </section>
          <MiniMap
            watched={watched}
            selectedId={selectedId}
            onOpen={onOpenMap}
            onShowing={setShowing}
          />
          <Horizon
            selectedId={selectedId}
            followId={showing}
            onOpenPlaces={() => onExplore("places")}
          />
        </m.div>

        <Column>
          <Widget icon={CalendarClock} title={t.upcoming} className="order-2 lg:order-0">
            <Coming onOpen={onOpenWork} />
          </Widget>
          <Widget
            icon={RouteIcon}
            title={t.routes}
            // On a short screen they give way: search and the menu list them too.
            // On a computer it stands in the right-hand column, under
            // what's coming, giving up whole rows to fit it.
            className="order-4 lg:order-0 lg:shrink"
          >
            <RouteRows onPick={onOpenRoute} />
          </Widget>
          <Widget
            icon={LayoutGrid}
            title={t.homeAllWorks(progress.works.total, WORKS.length - progress.works.total)}
            className="hidden lg:flex"
          >
            <WorkCells watched={watched} onOpen={onOpenWork} />
          </Widget>
          <Widget
            icon={History}
            title={t.homeYears}
            className="hidden lg:flex lg:min-h-28 lg:flex-1 lg:shrink"
            actions={[
              { label: t.modeRelease, onClick: () => onExplore("works", "release") },
              { label: t.modeChronology, onClick: () => onExplore("works", "chronology") },
            ]}
          >
            <YearBars watched={watched} />
          </Widget>
        </Column>
      </m.div>
    </main>
  );
}

// One side of home: its readouts, one under another. Below a computer's
// columns it steps aside, so its readouts take their own phone order.
function Column({ children }: { children: React.ReactNode }) {
  return (
    <div className="contents lg:flex lg:min-h-0 lg:flex-col lg:gap-5 lg:overflow-hidden">
      {children}
    </div>
  );
}
