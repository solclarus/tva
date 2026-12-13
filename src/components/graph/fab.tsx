import * as m from "motion/react-m";

import { cn } from "@/lib/utils";

export function FabBar({
  from,
  className,
  children,
}: {
  from: "top" | "bottom";
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <m.div
      initial={{ y: from === "top" ? -60 : 60, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className={cn("flex items-center gap-1 rounded-full hud-glass p-2", className)}
    >
      {children}
    </m.div>
  );
}

export function FabDivider({ vertical = false }: { vertical?: boolean }) {
  return (
    <div className={vertical ? "my-0.5 h-px w-5 bg-border/60" : "mx-0.5 h-5 w-px bg-border/60"} />
  );
}

// A control's name, shown on hover or keyboard focus beside the bar's icon
// (above the bottom bar, left of the side one, under the top one, right of
// the folded sidebar), and
// hidden while the control's own panel is open.
export type TipSide = "top" | "left" | "bottom" | "right";
const TIP_SIDE: Record<TipSide, string> = {
  top: "bottom-full left-1/2 mb-3 -translate-x-1/2",
  left: "top-1/2 right-full mr-4 -translate-y-1/2",
  bottom: "top-full left-1/2 mt-3 -translate-x-1/2",
  right: "top-1/2 left-full ml-4 -translate-y-1/2",
};

export function BarTip({
  label,
  side,
  children,
}: {
  label: string;
  side: TipSide;
  children: React.ReactNode;
}) {
  return (
    <span className="group/tip relative flex">
      {children}
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute z-50 rounded-full hud-glass px-3 py-1 text-xs whitespace-nowrap text-foreground opacity-0 transition-opacity",
          "group-hover/tip:opacity-100 group-hover/tip:delay-150 group-has-focus-visible/tip:opacity-100",
          "group-has-data-popup-open/tip:hidden",
          TIP_SIDE[side],
        )}
      >
        {label}
      </span>
    </span>
  );
}

// A row down the sidebar on the widest screens: an icon and its name, or in
// the folded sidebar (`group/rail` with `data-collapsed`) the icon alone.
export const SIDEBAR_ROW =
  "flex h-8 w-full items-center gap-3 rounded-item px-3 group-data-collapsed/rail:justify-center group-data-collapsed/rail:px-0 text-xs text-muted-foreground transition-colors hover:bg-tint/8 hover:text-foreground focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none aria-[current=page]:bg-tint/10 aria-[current=page]:text-foreground data-pressed:bg-tint/10 data-pressed:text-foreground";

// A sidebar row's name: beside its icon, or in the folded sidebar kept for
// screen readers alone.
export const SIDEBAR_LABEL = "group-data-collapsed/rail:sr-only";

// In the folded sidebar a row's name shows beside it on hover or focus.
export function RowTip({
  label,
  show,
  children,
}: {
  label: string;
  show: boolean;
  children: React.ReactNode;
}) {
  return show ? (
    <BarTip label={label} side="right">
      {children}
    </BarTip>
  ) : (
    children
  );
}
