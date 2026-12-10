import { cn } from "@/lib/utils";

// The width of everything at a screen's side on a computer (the card, the
// lists either side of places and characters, home's columns), in pixels:
// --side-width in globals.css.
export const SIDE_WIDTH = 384;
// The same on the right, beside the right list: past the sidebar below xl.
export const rightRoom = (wider: boolean) => (wider ? 16 : 112) + SIDE_WIDTH + 24;

// A list row that's picked: lit, as the view turns to it.
export const PRESSED =
  "aria-pressed:bg-marquee/10 aria-pressed:font-medium aria-pressed:ring-1 aria-pressed:ring-marquee/40";

export const SIDE_ROW =
  "flex w-full items-center gap-2 rounded-item px-1.5 py-1 text-left text-xs transition-colors hover:bg-tint/8 focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none";

// A count in a side list: an icon and the number, the words read out only;
// the card the row opens says it in full.
export function SideCount({
  icon: Icon,
  n,
  label,
  className,
}: {
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  n: React.ReactNode;
  label: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 font-mono text-muted-foreground tabular-nums",
        className,
      )}
    >
      <Icon className="size-3 opacity-70" aria-hidden />
      <span aria-hidden>{n}</span>
      <span className="sr-only">{label}</span>
    </span>
  );
}

export function SideList({
  side,
  wider = false,
  label,
  icon,
  listLabel,
  listRef,
  className,
  children,
}: {
  side: "left" | "right";
  wider?: boolean;
  label: string;
  icon: React.ReactNode;
  listLabel?: string;
  listRef?: React.Ref<HTMLOListElement>;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-label={label}
      // Docked down the right on the widest screens: the card and the zoom
      // keep clear of it (see --pane).
      data-pane={wider ? side : undefined}
      className={cn(
        "absolute z-20 flex w-(--side-width) flex-col gap-2 p-3",
        // Beside the sidebar on the widest screens, a pane down the screen's
        // edge, as in an issue tracker; narrower, a panel floating clear of
        // the bar's column.
        wider
          ? "inset-y-0 border-tint/10 bg-background/75 backdrop-blur-xl"
          : "inset-y-4 rounded-surface hud-glass",
        side === "left"
          ? wider
            ? "left-0 border-r"
            : "left-4"
          : wider
            ? "right-0 border-l"
            : "right-28",
        className,
      )}
    >
      <h2 className="flex items-center gap-2 text-xs font-medium">
        {icon}
        <span className="min-w-0 truncate">{label}</span>
      </h2>
      <ol
        ref={listRef}
        aria-label={listLabel ?? label}
        className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain"
      >
        {children}
      </ol>
    </section>
  );
}
