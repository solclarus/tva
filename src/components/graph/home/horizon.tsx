// The places' globe at the foot of home.

import { Earth, MapPin } from "lucide-react";
import { lazy, Suspense, useEffect, useRef } from "react";

import { PLACES, placeLabel, SPOTS } from "@/data/locations";
import { holdBoot } from "@/lib/boot";
import { WORK_BY_ID } from "@/lib/graph/relations";
import { useI18n } from "@/lib/i18n";
import { useCycle } from "@/lib/use-cycle";
import { useNear } from "@/lib/use-near";
import { useSize } from "@/lib/use-size";
import { cn } from "@/lib/utils";

import { FOCUS, OpenCue } from "./shared";

// The globe and its map of the world load only when home is shown.
const HomeGlobe = lazy(() => import("./home-globe"));

// What the globe shows, one after another: the places most works are set
// in, a real one and a made-up one among them.
const SHOWN = [...SPOTS].sort((a, b) => b.works.length - a.works.length).slice(0, 6);
const SHOW_MS = 4200;

// The places' globe rising at the foot of the middle like a horizon, only
// most of it above the edge; a computer's alone. A picture, not a control:
// it turns to the places of the work the map above is showing, so the two
// show one work together; to the open card's work while there is one; and,
// for a work with no places, to one busy place after another. The label
// opens the places.
export function Horizon({
  selectedId,
  followId,
  onOpenPlaces,
}: {
  selectedId: string | null;
  // The work the map above is showing.
  followId: string | null;
  onOpenPlaces: () => void;
}) {
  const { t, locale, titleOf } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  const { width } = useSize(ref);
  // The globe's libraries are the heaviest on home: they load only once
  // it's on screen (never on a phone, where it's hidden).
  const near = useNear(ref);
  const size = Math.round(Math.min(width * 0.62, 480));
  // Showing from the start (on a computer), it holds the boot screen until
  // it's painted, so it doesn't arrive a beat after everything else.
  const shown = size > 0 && near;
  const release = useRef<(() => void) | null>(null);
  useEffect(() => {
    if (!shown || release.current) return;
    release.current = holdBoot();
  }, [shown]);
  useEffect(() => () => release.current?.(), []);
  // The map's work, while it has places of its own.
  const follow = selectedId === null && followId && PLACES[followId] ? followId : null;
  const followed = follow ? WORK_BY_ID.get(follow) : undefined;
  const index = useCycle(SHOWN.length, SHOW_MS, shown && selectedId === null && !follow);
  const spot = selectedId === null && !follow ? SHOWN[index] : undefined;
  return (
    <div
      ref={ref}
      // A computer's alone, like the map above it.
      className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-[42%] justify-center overflow-hidden lg:flex"
    >
      {shown && (
        <div className="absolute bottom-0 translate-y-[22%]" style={{ width: size, height: size }}>
          <Suspense fallback={null}>
            <HomeGlobe
              size={size}
              selectedId={selectedId ?? follow}
              showing={spot?.key ?? null}
              onReady={() => release.current?.()}
            />
          </Suspense>
        </div>
      )}
      {followed && (
        // The map's work, and how many places it's set in; keyed, so each
        // fades in as the globe turns.
        <p
          key={followed.id}
          className="absolute top-2 left-1/2 z-10 flex max-w-[90%] -translate-x-1/2 animate-in items-center gap-1.5 rounded-full bg-background/60 px-3 py-1 text-xs whitespace-nowrap text-muted-foreground backdrop-blur fade-in"
        >
          <MapPin className="size-3.5 shrink-0 text-marquee" aria-hidden />
          <span className="truncate">
            {t.homeGlobeFollows(titleOf(followed), PLACES[followed.id]!.length)}
          </span>
        </p>
      )}
      {spot && (
        // Keyed, so each place fades in as the globe turns to it.
        <p
          key={spot.key}
          className="absolute top-2 left-1/2 z-10 flex -translate-x-1/2 animate-in items-center gap-1.5 rounded-full bg-background/60 px-3 py-1 text-xs whitespace-nowrap text-muted-foreground backdrop-blur fade-in"
        >
          <MapPin className="size-3.5 text-marquee" aria-hidden />
          {t.homeGlobeShows(placeLabel(spot, locale === "ja"), spot.works.length)}
        </p>
      )}
      {/* The globe, as far as it shows, is one way into the places. */}
      <button
        type="button"
        onClick={onOpenPlaces}
        aria-label={t.homeOpenPlaces}
        className={cn(
          "group pointer-events-auto absolute bottom-0 flex cursor-pointer items-end justify-center rounded-t-full pb-4",
          FOCUS,
        )}
        style={{ width: size, height: size * 0.78 }}
      >
        <OpenCue icon={Earth}>{t.homeOpenPlaces}</OpenCue>
      </button>
    </div>
  );
}
