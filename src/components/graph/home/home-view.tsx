import { CalendarClock, ChartColumnBig, Earth, Play, Route as RouteIcon } from "lucide-react";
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
import { CardShade } from "../card-parts";
import { ICON } from "../icons";
import type { DisplayTarget } from "../views";
import { Horizon } from "./horizon";
import { Coming, RouteRows } from "./lists";
import { MiniMap } from "./mini-map";
import { CaughtUp, NextWork, UpNext } from "./next-work";
import { FranchiseBars, Gauge } from "./readouts";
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
      {/* Home in three columns, each one thing (on a phone, what it has
          room for, stacked, the next work first): what to watch (the next
          work and those after it, then what's coming); the views to explore
          (the connections map over the places' globe); and your watching
          (progress over the routes). A computer's fits its screen: home
          never scrolls there. */}
      <m.div
        variants={{ shown: { transition: { staggerChildren: 0.05 } } }}
        initial="hidden"
        animate="shown"
        className="mx-auto flex max-w-[110rem] flex-col gap-section lg:grid lg:min-h-0 lg:w-full lg:flex-1 lg:grid-cols-12 lg:gap-block"
      >
        <Column className="lg:col-span-5">
          <Widget
            icon={Play}
            title={t.homeNext}
            actions={[{ label: t.homeMarkMany, onClick: onMarkInList }]}
            className="order-1 lg:order-0"
          >
            <p className="-mt-1 font-mono text-xs text-muted-foreground tabular-nums">
              {t.homeRailCount(Math.min(index + 1, RECOMMENDED.length), RECOMMENDED.length)}
            </p>
            {next ? <NextWork work={next} onOpen={onOpenWork} /> : <CaughtUp onOpen={onOpenWork} />}
            <UpNext index={index} watched={watched} selectedId={selectedId} onOpen={onOpenWork} />
          </Widget>
          <Widget
            icon={CalendarClock}
            title={t.upcoming}
            className="order-2 lg:order-0 lg:overflow-hidden"
          >
            <Coming selectedId={selectedId} onOpen={onOpenWork} />
          </Widget>
        </Column>

        {/* The two views as pictures that move on their own, ways into the
            real ones: a computer's alone. The timelines are a link away. */}
        <Column className="hidden lg:col-span-4 lg:flex">
          <Widget
            icon={ICON.connections}
            title={t.connectionsMap}
            className="lg:flex-3"
            actions={[
              { label: t.modeRelease, onClick: () => onExplore("works", "release") },
              { label: t.modeChronology, onClick: () => onExplore("works", "chronology") },
            ]}
          >
            <MiniMap
              watched={watched}
              selectedId={selectedId}
              onOpen={onOpenMap}
              onShowing={setShowing}
            />
          </Widget>
          <Widget icon={Earth} title={t.displayPlaces} className="lg:flex-2 lg:overflow-hidden">
            <Horizon
              selectedId={selectedId}
              followId={showing}
              onOpenPlaces={() => onExplore("places")}
            />
          </Widget>
        </Column>

        <Column className="lg:col-span-3">
          <Widget
            icon={ChartColumnBig}
            title={t.progress}
            // Your watching lives here: share it from its heading.
            tool={progress.works.watched > 0 && <ShareProgress progress={progress} />}
            className="order-3 lg:order-0"
          >
            <Gauge works={progress.works} minutes={progress.minutes} />
            <FranchiseBars franchises={progress.franchises} />
          </Widget>
          <Widget icon={RouteIcon} title={t.routes} className="order-4 lg:order-0">
            <RouteRows onPick={onOpenRoute} />
          </Widget>
        </Column>
      </m.div>
      {cardShown && <CardShade />}
    </main>
  );
}

// One column of home on a computer, its blocks a block apart; on a phone
// its blocks join the page's own order.
function Column({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("contents lg:flex lg:min-h-0 lg:flex-col lg:gap-block", className)}>
      {children}
    </div>
  );
}
