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
// (above the bottom bar, left of the side one, under the top one), and
// hidden while the control's own panel is open.
export type TipSide = "top" | "left" | "bottom";
const TIP_SIDE: Record<TipSide, string> = {
  top: "bottom-full left-1/2 mb-3 -translate-x-1/2",
  left: "top-1/2 right-full mr-4 -translate-y-1/2",
  bottom: "top-full left-1/2 mt-3 -translate-x-1/2",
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
          "pointer-events-none absolute z-50 rounded-full hud-glass px-2.5 py-1 text-xs whitespace-nowrap text-foreground opacity-0 transition-opacity",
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
