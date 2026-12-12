import {
  CalendarClock,
  ChartColumnBig,
  Earth,
  History,
  Play,
  Route as RouteIcon,
} from "lucide-react";
import * as m from "motion/react-m";
import { useMemo, useState } from "react";

import type { WorkNode } from "@/data/works";
import type { ViewMode } from "@/lib/graph/layout";
import { useI18n } from "@/lib/i18n";
import { journeyIndex, RECOMMENDED } from "@/lib/next-up";
import { progressOf } from "@/lib/progress";
import { cn } from "@/lib/utils";
import { useWatched } from "@/lib/watched";

import { Brand } from "../brand";
import { ShareProgress } from "../card-buttons";
import { ICON } from "../icons";
import type { DisplayTarget } from "../views";
import { Horizon } from "./horizon";
import { Coming, RouteRows } from "./lists";
import { MiniMap } from "./mini-map";
import { CaughtUp, NextWork, UpNext } from "./next-work";
import { FranchiseBars, Gauge, PhaseBars, YearBars } from "./readouts";
import { Widget } from "./shared";

interface Props {
  // The work whose card is open, marked on the map.
  selectedId: string | null;
  // A card is open over home: home dims behind it, as the lists do.
  cardShown: boolean;
  // Each opens its card here, over home; only the links named for a view
  // (and the bar) move to it.
  onOpenWork: (id: string) => void;
  onOpenRoute: (id: string) => void;
  onExplore: (target: DisplayTarget, order?: ViewMode) => void;
  // The map, at the work its preview was showing (or the open card's).
  onOpenMap: (id: string | null) => void;
  onMarkInList: () => void;
}

export function HomeView({
  selectedId,
  cardShown,
  onOpenWork,
  onOpenRoute,
  onExplore,
  onOpenMap,
  onMarkInList,
}: Props) {
  const { t } = useI18n();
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
        "relative h-dvh overflow-y-auto overscroll-contain hud-ground lg:flex lg:flex-col lg:overflow-hidden",
        // Clear of the command bar: along the bottom on phones, the controls'
        // column on the right (lg), then the bar along the top (xl).
        "px-4 pt-5 pb-28 sm:px-6 lg:py-5 lg:pr-28 lg:pl-8 xl:pr-8",
      )}
    >
      {/* What this is, above everything; a computer wide enough has it in
          the sidebar. */}
      <header className="mb-section lg:mb-block xl:hidden">
        <Brand tagline />
      </header>
      {/* Home in blocks of differing widths, set off by space alone (no
          frames), in two bands that fill a computer's screen: the first as
          tall as it needs, the second what's left, its globe and chart
          shrinking to fit: home never scrolls there. A phone stacks what
          it has room for, the next work first. */}
      <m.div
        variants={{ shown: { transition: { staggerChildren: 0.05 } } }}
        initial="hidden"
        animate="shown"
        className="mx-auto flex max-w-[110rem] flex-col gap-section lg:grid lg:min-h-0 lg:w-full lg:flex-1 lg:grid-cols-12 lg:grid-rows-[auto_minmax(0,1fr)] lg:gap-block"
      >
        <Widget
          icon={Play}
          title={t.homeNext}
          actions={[{ label: t.homeMarkMany, onClick: onMarkInList }]}
          className="order-1 lg:order-0 lg:col-span-4"
        >
          <p className="-mt-1 font-mono text-xs text-muted-foreground tabular-nums">
            {t.homeRailCount(Math.min(index + 1, RECOMMENDED.length), RECOMMENDED.length)}
          </p>
          {next ? <NextWork work={next} onOpen={onOpenWork} /> : <CaughtUp onOpen={onOpenWork} />}
          <UpNext index={index} watched={watched} selectedId={selectedId} onOpen={onOpenWork} />
        </Widget>

        {/* The map that moves on its own, a way into the real one: a
            computer's alone. */}
        <Widget
          icon={ICON.connections}
          title={t.connectionsMap}
          className="hidden lg:col-span-5 lg:flex"
        >
          <MiniMap
            watched={watched}
            selectedId={selectedId}
            onOpen={onOpenMap}
            onShowing={setShowing}
          />
        </Widget>

        <Widget
          icon={ChartColumnBig}
          title={t.progress}
          // Your watching lives here: share it from its heading.
          tool={progress.works.watched > 0 && <ShareProgress progress={progress} />}
          className="order-3 lg:order-0 lg:col-span-3"
        >
          <Gauge works={progress.works} minutes={progress.minutes} />
          <PhaseBars phases={progress.phases} />
          <FranchiseBars franchises={progress.franchises} />
        </Widget>

        <Widget
          icon={Earth}
          title={t.displayPlaces}
          className="hidden lg:col-span-3 lg:flex lg:overflow-hidden"
        >
          <Horizon
            selectedId={selectedId}
            followId={showing}
            onOpenPlaces={() => onExplore("places")}
          />
        </Widget>

        <Widget
          icon={CalendarClock}
          title={t.upcoming}
          className="order-2 lg:order-0 lg:col-span-4 lg:overflow-hidden"
        >
          <Coming selectedId={selectedId} onOpen={onOpenWork} />
        </Widget>

        {/* When things came out, over the routes through them. */}
        <div className="contents lg:col-span-5 lg:flex lg:min-h-0 lg:flex-col lg:gap-block">
          <Widget
            icon={History}
            title={t.homeYears}
            className="hidden lg:flex lg:min-h-0 lg:flex-1"
            actions={[
              { label: t.modeRelease, onClick: () => onExplore("works", "release") },
              { label: t.modeChronology, onClick: () => onExplore("works", "chronology") },
            ]}
          >
            <YearBars watched={watched} />
          </Widget>
          <Widget icon={RouteIcon} title={t.routes} className="order-4 lg:order-0 lg:shrink-0">
            <RouteRows onPick={onOpenRoute} />
          </Widget>
        </div>
      </m.div>
      {cardShown && (
        <div
          aria-hidden
          className="pointer-events-none fixed inset-0 z-30 animate-in bg-shade duration-200 fade-in"
        />
      )}
    </main>
  );
}
