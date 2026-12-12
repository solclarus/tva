import { Film, Palette, Tv } from "lucide-react";

import {
  EARTH_META,
  FRANCHISE_META,
  type EarthId,
  type Franchise,
  type Medium,
} from "@/data/works";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

// Each kind of work: its name and its icon.
export const MEDIUM_META: Record<
  Medium,
  {
    label: "mediumMovie" | "mediumSeries" | "mediumAnimation";
    icon: typeof Film;
    // Its chip's color (globals.css's --tone-*), lit as the icons are.
    tone: string;
  }
> = {
  movie: { label: "mediumMovie", icon: Film, tone: "var(--tone-amber)" },
  series: { label: "mediumSeries", icon: Tv, tone: "var(--tone-sky)" },
  animation: { label: "mediumAnimation", icon: Palette, tone: "var(--tone-violet)" },
};

// The kind as a chip in its own color, lit as the icons are: the card's
// facts and the list's rows alike. On the light theme its text is the
// color deepened toward the ink, so it reads on the pale ground.
export function MediumChip({
  medium,
  small = false,
  className,
}: {
  medium: Medium;
  small?: boolean;
  className?: string;
}) {
  const { t } = useI18n();
  const meta = MEDIUM_META[medium];
  return (
    <span
      style={{ "--chip": meta.tone } as React.CSSProperties}
      className={cn(
        "shrink-0 rounded-full border border-[color-mix(in_oklab,var(--chip)_45%,transparent)] bg-[color-mix(in_oklab,var(--chip)_14%,transparent)] font-medium whitespace-nowrap text-(--chip) in-[.light]:text-[color-mix(in_oklab,var(--chip)_45%,#0b1520)]",
        small ? "px-2 text-xs/4" : "px-2 text-xs/5",
        className,
      )}
    >
      {t[meta.label]}
    </span>
  );
}

// A work's three labels, told apart by shape as well as color: its kind
// a pill filled with its color (above); its franchise a quiet pill with
// its colored dot; its Earth a squarer tag with a ring, its world.
const TAG = "inline-flex shrink-0 items-center whitespace-nowrap border border-tint/12 bg-tint/6";

// A group's tag in its heading (the lists and tiles), a size up from the
// tags on the works.
export const GROUP_TAG = "gap-1.5 px-3 text-sm/7";

export function FranchiseTag({
  franchise,
  small = false,
  className,
}: {
  franchise: Franchise;
  small?: boolean;
  className?: string;
}) {
  const { franchiseLabel } = useI18n();
  return (
    <span
      className={cn(
        TAG,
        "rounded-full text-foreground/85",
        small ? "gap-1 px-2 text-xs/4" : "gap-1 px-2 text-xs/5",
        className,
      )}
    >
      <span
        aria-hidden
        className={cn("size-2 shrink-0 rounded-full", FRANCHISE_META[franchise].colorClass)}
      />
      {franchiseLabel(franchise)}
    </span>
  );
}

export function EarthTag({
  earth,
  small = false,
  className,
}: {
  earth: EarthId;
  small?: boolean;
  className?: string;
}) {
  const { earthLabel } = useI18n();
  return (
    <span
      className={cn(
        TAG,
        "rounded-thumb font-mono text-foreground/85 tabular-nums",
        small ? "gap-1 px-2 text-xs/4" : "gap-1 px-2 text-xs/5",
        className,
      )}
    >
      {/* A ring: the colored world, hollow. */}
      <span
        aria-hidden
        className={cn(
          "grid size-2 shrink-0 place-items-center rounded-full",
          EARTH_META[earth].colorClass,
        )}
      >
        <span className="size-1 rounded-full bg-card" />
      </span>
      {earthLabel(earth)}
    </span>
  );
}
