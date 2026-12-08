// The places' globe at the foot of home.

import { ChevronRight, Earth, MapPin } from "lucide-react";
import { lazy, Suspense, useEffect, useRef } from "react";

import { placeLabel, SPOTS } from "@/data/locations";
import { holdBoot } from "@/lib/boot";
import { useI18n } from "@/lib/i18n";
import { useCycle } from "@/lib/use-cycle";
import { useNear } from "@/lib/use-near";
import { useSize } from "@/lib/use-size";
import { cn } from "@/lib/utils";

import { FOCUS } from "./shared";

// The globe and its map of the world load only when home is shown.
const HomeGlobe = lazy(() => import("./home-globe"));

// What the globe shows, one after another: the places most works are set
// in, a real one and a made-up one among them.
const SHOWN = [...SPOTS].sort((a, b) => b.works.length - a.works.length).slice(0, 6);
const SHOW_MS = 4200;

// The places' globe rising at the foot of the middle like a horizon, only
// most of it above the edge; a computer's alone. A picture, not a control:
// it turns to one busy place after another, named underneath, and to the
// open card's work while there is one. The label opens the places.
export function Horizon({
  selectedId,
  onOpenPlaces,
}: {
  selectedId: string | null;
  onOpenPlaces: () => void;
}) {
  const { t, locale } = useI18n();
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
  const index = useCycle(SHOWN.length, SHOW_MS, shown && selectedId === null);
  const spot = selectedId === null ? SHOWN[index] : undefined;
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
              selectedId={selectedId}
              showing={spot?.key ?? null}
              onReady={() => release.current?.()}
            />
          </Suspense>
        </div>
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
      <button
        type="button"
        onClick={onOpenPlaces}
        className={cn(
          "pointer-events-auto absolute bottom-2 inline-flex items-center gap-1 rounded-full bg-background/60 px-2.5 py-1 text-xs text-muted-foreground backdrop-blur transition-colors hover:text-foreground lg:bottom-4",
          FOCUS,
        )}
      >
        <Earth className="size-3.5 text-marquee" aria-hidden />
        {t.displayPlaces}
        <ChevronRight className="size-3" aria-hidden />
      </button>
    </div>
  );
}
