import {
  CalendarClock,
  ChartColumnBig,
  Earth,
  Footprints,
  Play,
  Route as RouteIcon,
  Users,
} from "lucide-react";
import * as m from "motion/react-m";
import { useMemo, useState } from "react";

import type { WorkNode } from "@/data/works";
import type { ViewMode } from "@/lib/graph/layout";
import { useI18n } from "@/lib/i18n";
import { comingSoon, journeyIndex, RECOMMENDED } from "@/lib/next-up";
import { progressOf } from "@/lib/progress";
import { cn } from "@/lib/utils";
import { useWatched } from "@/lib/watched";

import { Brand } from "../brand";
import { ShareProgress } from "../card-buttons";
import { CardShade } from "../card-parts";
import { ICON } from "../icons";
import { PhoneHeader } from "../phone-header";
import type { DisplayTarget } from "../views";
import { Cast } from "./cast";
import { FirstSteps } from "./first-steps";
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
  // With nothing marked there's no next work to show: home asks instead.
  const asking = watched.size === 0;
  const [picking, setPicking] = useState(false);
  // Everything out watched: Up next shows what comes out next.
  const soon = next ? undefined : comingSoon(1)[0];
  const shown = next ?? soon;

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
      <PhoneHeader
        icon={ICON.home}
        screen={t.displayHome}
        className="-top-5 -mx-4 -mt-5 mb-4 sm:-mx-6"
      />
      {/* What this is, above everything; a computer wide enough has it in
          the sidebar, a phone in its bar. */}
      <header className="mb-block hidden lg:block xl:hidden">
        <Brand tagline />
      </header>
      {/* A bento of tiles on a computer, two rows split differently so it
          doesn't read as columns; the top row as tall as Up next needs,
          the bottom taking the rest. It fits the screen: home never
          scrolls there. A phone stacks the tiles, Up next first and how far
          along you are under it, then the previews as ways into the other
          screens. */}
      <m.div
        variants={{ shown: { transition: { staggerChildren: 0.05 } } }}
        initial="hidden"
        animate="shown"
        className="mx-auto flex max-w-[110rem] flex-col gap-3 lg:grid lg:max-h-224 lg:min-h-0 lg:w-full lg:flex-1 lg:grid-cols-12 lg:grid-rows-[auto_minmax(0,1fr)]"
      >
        {asking ? (
          <Widget
            icon={Footprints}
            title={t.firstTitle}
            // Picking wants room: it opens out over the tiles beside it, your
            // progress and the routes left in view. Else as tall as Up next.
            className={cn(
              "order-1 lg:order-0",
              picking ? "lg:col-span-9 lg:row-span-2" : "lg:col-span-5 lg:h-112",
            )}
          >
            <FirstSteps onOpenRoute={onOpenRoute} onPicking={setPicking} />
          </Widget>
        ) : (
          <Widget
            icon={Play}
            title={t.homeNext}
            actions={[{ label: t.homeMarkMany, onClick: onMarkInList }]}
            className="order-1 lg:order-0 lg:col-span-5"
          >
            <p className="-mt-1 font-mono text-xs text-muted-foreground tabular-nums">
              {next ? t.homeRailCount(index + 1, RECOMMENDED.length) : t.homeCaughtUp}
            </p>
            {shown ? (
              <NextWork work={shown} selected={shown.id === selectedId} onOpen={onOpenWork} />
            ) : (
              <CaughtUp />
            )}
            <UpNext index={index} watched={watched} selectedId={selectedId} onOpen={onOpenWork} />
          </Widget>
        )}

        {/* The views as pictures that move on their own, ways into the
            real ones; on a phone each a fixed height, as there's no row to
            fill. The timelines are a link away. */}
        <Widget
          icon={ICON.connections}
          title={t.connectionsMap}
          className={cn(
            "order-3 h-80 lg:order-0 lg:col-span-4 lg:col-start-6 lg:row-start-1 lg:h-auto",
            picking && asking && "lg:hidden",
          )}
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

        <Widget
          icon={ChartColumnBig}
          title={t.progress}
          // Your watching lives here: share it from its heading.
          tool={progress.works.watched > 0 && <ShareProgress progress={progress} />}
          className="order-2 lg:order-0 lg:col-span-3 lg:col-start-10 lg:row-start-1"
        >
          <Gauge works={progress.works} minutes={progress.minutes} />
          <FranchiseBars franchises={progress.franchises} />
        </Widget>

        <Widget
          icon={CalendarClock}
          title={t.upcoming}
          className={cn(
            "order-6 lg:order-0 lg:col-span-3 lg:row-start-2 lg:overflow-hidden",
            picking && asking && "lg:hidden",
          )}
        >
          <Coming
            selectedId={selectedId}
            onOpen={onOpenWork}
            onOpenRoute={onOpenRoute}
            skip={soon?.id}
          />
        </Widget>

        <Widget
          icon={Users}
          title={t.displayCharacters}
          className={cn(
            "order-4 h-80 lg:order-0 lg:col-span-3 lg:col-start-4 lg:row-start-2 lg:h-auto",
            picking && asking && "lg:hidden",
          )}
        >
          <Cast onOpenCharacters={() => onExplore("characters")} />
        </Widget>

        <Widget
          icon={Earth}
          title={t.displayPlaces}
          className={cn(
            "order-5 h-80 lg:order-0 lg:col-span-3 lg:col-start-7 lg:row-start-2 lg:h-auto",
            picking && asking && "lg:hidden",
          )}
        >
          <Horizon
            selectedId={selectedId}
            followId={showing}
            onOpenPlaces={() => onExplore("places")}
          />
        </Widget>

        <Widget
          icon={RouteIcon}
          title={t.routes}
          className="order-7 lg:order-0 lg:col-span-3 lg:col-start-10 lg:row-start-2 lg:overflow-hidden"
        >
          <RouteRows onPick={onOpenRoute} scroll />
        </Widget>
      </m.div>
      {cardShown && <CardShade />}
    </main>
  );
}
