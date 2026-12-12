import { useEffect, useMemo } from "react";

import { PLACES, placeLabel, placeParts, SPOTS } from "@/data/locations";
import { useI18n } from "@/lib/i18n";

import { Globe, middleOf, type GlobeView } from "../globe";

const HOME = middleOf(SPOTS);

// On home the globe rises from the foot of the screen, its lower part
// hidden: it faces a little below what it means to show, so that sits in
// the part that's seen rather than under the edge.
const TILT = 28;

// The places' globe on the home dashboard, a picture rather than a
// control: it turns to `showing` (a place, one after another) and holds,
// its pin named. With a work's card open it turns to that work's places,
// marked, instead.
export default function HomeGlobe({
  size,
  selectedId,
  showing,
  onReady,
}: {
  size: number;
  selectedId: string | null;
  showing: string | null;
  // Once its first frame is painted.
  onReady?: () => void;
}) {
  useEffect(() => {
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => onReady?.());
    });
    return () => cancelAnimationFrame(frame);
    // Once, on mount.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const { locale } = useI18n();
  const own = selectedId ? PLACES[selectedId] : undefined;
  const ownKeys = useMemo(
    () => new Set(own?.map((p) => `${p.lat},${p.lon},${p.name}`) ?? []),
    [own],
  );
  const shown = own ? undefined : SPOTS.find((s) => s.key === showing);
  const facing: GlobeView = own ? middleOf(own) : (shown ?? HOME);
  const target = useMemo(
    () => ({ lat: Math.max(-60, facing.lat - TILT), lon: facing.lon }),
    [facing.lat, facing.lon],
  );
  const pins = SPOTS.map((s) => ({
    key: s.key,
    lat: s.lat,
    lon: s.lon,
    label: placeLabel(s, locale === "ja"),
    // On home's small globe only what's shown is named.
    name:
      ownKeys.has(s.key) || s.key === shown?.key ? placeParts(s, locale === "ja").name : undefined,
    fictional: s.fictional,
    emphasis: ownKeys.has(s.key) || s.key === shown?.key,
    dim: ownKeys.size > 0 && !ownKeys.has(s.key),
  }));
  return <Globe pins={pins} target={target} size={size} still interactive={false} />;
}
