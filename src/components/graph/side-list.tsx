import { cn } from "@/lib/utils";

// The lists that stand either side of a view on a computer (places,
// characters): each list's width, narrower between the sidebar and the
// top bar.
export const SIDE = { lg: 240, xl: 288 };

// A list row that's picked: lit, as the view turns to it.
export const PRESSED =
  "aria-pressed:bg-marquee/10 aria-pressed:font-medium aria-pressed:ring-1 aria-pressed:ring-marquee/40";

export const SIDE_ROW =
  "flex w-full items-center gap-2 rounded-item px-1.5 py-1 text-left text-xs transition-colors hover:bg-tint/8 focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none";

export function SideList({
  side,
  width,
  wider = false,
  label,
  icon,
  listLabel,
  listRef,
  className,
  children,
}: {
  side: "left" | "right";
  width: number;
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
      style={{ width }}
      className={cn(
        "absolute bottom-6 z-20 flex flex-col gap-2 rounded-surface hud-glass p-3",
        // Below the top bar where it lines the top (xl); else from the top.
        side === "left" ? "left-6" : wider ? "right-6" : "right-28",
        wider ? "top-24" : "top-6",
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
