import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

import { Mark } from "./brand";
import { toneOf } from "./icon-tones";

// A phone's bar along the top of a screen that scrolls (home, the lists and
// tiles, the app's pages): the mark, TVA, and the page with its icon in its
// color, as the sidebar names it, in one short line. It stays as the page
// scrolls under it, frosted. A phone alone: wider screens have the sidebar
// or the bar. `className` pulls it out over its screen's padding, and sets
// `top` to minus that padding: a sticky box stops inside its scroller's
// padding. The page's name isn't a heading: the screen is named already.
export function PhoneHeader({
  icon: Icon,
  screen,
  className,
}: {
  icon: LucideIcon;
  // The page's name alone ("Works"), not how it's laid out.
  screen: string;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "sticky z-20 border-b border-tint/10 bg-canvas/90 pt-[env(safe-area-inset-top)] backdrop-blur-md backdrop-saturate-150 lg:hidden",
        className,
      )}
    >
      <div className="flex h-14 items-center gap-3 px-4 sm:px-6">
        <Mark className="size-8 shrink-0" />
        <span className="font-mono text-sm font-semibold tracking-wider text-marquee">TVA</span>
        <span aria-hidden className="h-5 w-px bg-tint/20" />
        <span className="flex min-w-0 items-center gap-2 text-base font-semibold text-foreground">
          <Icon className="size-5 shrink-0" style={toneOf(Icon)} aria-hidden />
          <span className="truncate">{screen}</span>
        </span>
      </div>
    </header>
  );
}
