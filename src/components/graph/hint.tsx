import { Hand } from "lucide-react";

import { cn } from "@/lib/utils";

// A line on what to do first, at the foot of a view (above the bar on a
// phone), quiet enough to leave alone once it's read.
export function Hint({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <p
      className={cn(
        "pointer-events-none absolute bottom-24 left-1/2 z-10 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2 rounded-full bg-background/70 px-3 py-2 text-xs whitespace-nowrap text-muted-foreground backdrop-blur lg:bottom-6",
        className,
      )}
    >
      <Hand className="size-4 shrink-0 text-marquee" aria-hidden />
      {children}
    </p>
  );
}
